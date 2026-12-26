package ai.caitlyn.codegen.python;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import ai.caitlyn.codegen.model.PreparedModel;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.build.MockManifest;
import software.amazon.smithy.build.PluginContext;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.node.Node;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.ShapeId;

/**
 * An operation whose @filterable has a custom part (PROTOCOL.md 18): its @httpQueryParams member is the runtime's
 * CustomFilters, and its spec names the rules read, so the runtime checks the filters before sending.
 */
class CustomFiltersTest {

    static final ShapeId SERVICE = ShapeId.from("ai.caitlyn.v3#Caitlyn");
    static Model base;

    @BeforeAll
    static void load() {
        base = Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap();
    }

    /** The repository's model with SearchTestThings and its rules read, the search's @filterable being {@code filterable}. */
    static Model withSearch(String filterable) {
        return withSearch(filterable, "@httpQueryParams filters: TestFilterParams");
    }

    static Model withSearch(String filterable, String filtersMember) {
        String smithy = """
                $version: "2"
                namespace ai.caitlyn.v3

                @readonly
                @ai.caitlyn.traits#clientMethod(namespace: "testThings", name: "search")
                %s
                @http(method: "GET", uri: "/v3/test-things/{thingId}/search")
                operation SearchTestThings {
                    input := {
                        @required @httpLabel thingId: String
                        @required @httpQuery("q") q: String
                        %s
                    }
                    output := { @required items: TestThingList }
                }

                @readonly
                @ai.caitlyn.traits#clientMethod(namespace: "testThings", name: "filterRules")
                @http(method: "GET", uri: "/v3/test-things/{thingId}/filter-rules")
                operation GetTestThingFilterRules {
                    input := { @required @httpLabel thingId: String }
                    output := { @required fields: TestThingList }
                }

                map TestFilterParams { key: String, value: String }
                list TestThingList { member: String }
                """.formatted(filterable, filtersMember);
        Model added = Model.assembler().discoverModels().disableValidation().addModel(base).addUnparsedModel("search.smithy", smithy)
                .assemble().unwrap();
        ServiceShape service = added.expectShape(SERVICE, ServiceShape.class).toBuilder()
                .addOperation(ShapeId.from("ai.caitlyn.v3#SearchTestThings"))
                .addOperation(ShapeId.from("ai.caitlyn.v3#GetTestThingFilterRules")).build();
        return added.toBuilder().addShape(service).build();
    }

    static final String CUSTOM = """
            @ai.caitlyn.traits#filterable(custom: {path: "metadata", member: "filters", rules: "ai.caitlyn.v3#GetTestThingFilterRules"})""";

    static String generate(Model model) {
        MockManifest manifest = new MockManifest();
        new CaitlynPythonPlugin().execute(PluginContext.builder().model(model).fileManifest(manifest)
                .settings(Node.objectNodeBuilder().withMember("service", SERVICE.toString()).withMember("package", "caitlyn").build())
                .build());
        return manifest.getFiles().stream().sorted().map(p -> manifest.expectFileString(p)).collect(Collectors.joining("\n"));
    }

    static long count(String code, String word) {
        return code.split(java.util.regex.Pattern.quote(word), -1).length - 1L;
    }

    @Test
    void theCustomMemberIsCustomFiltersAndTheSpecNamesTheRulesRead() {
        String out = generate(withSearch(CUSTOM));
        assertTrue(out.matches("(?s).*Member\\(\"filters\", \"[^\"]*\", \"query_params\"\\),.*"), "the member is query_params");
        assertTrue(out.contains("filter_rules=(\"GetTestThingFilterRules\", \"/v3/test-things/{thingId}/filter-rules\"),"), "the spec names the rules read");
        assertTrue(out.contains("filters: CustomFilters | None = None"), "the parameter is typed CustomFilters");
        assertTrue(out.contains("from caitlyn_core import") && out.contains("\"CustomFilters\","), "the package exports CustomFilters");
    }

    @Test
    void anOperationWithoutACustomPartGetsNothingNew() {
        String out = generate(withSearch("@ai.caitlyn.traits#filterable(fields: {name: [\"eq\"]})", "@httpQuery(\"filter[name][eq]\") name: String"));
        // Nothing beyond what the repository's model makes on its own, which has custom filters of its own
        String repository = generate(Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap());
        assertEquals(count(repository, "filter_rules="), count(out, "filter_rules="));
        assertEquals(count(repository, "CustomFilters"), count(out, "CustomFilters"));
    }

    @Test
    void httpQueryParamsWithoutACustomPartIsRefused() {
        CodegenException e = assertThrows(CodegenException.class, () -> generate(withSearch("")));
        assertTrue(e.getMessage().contains("@httpQueryParams is supported only on the member @filterable's custom.member names"), e.getMessage());
    }

    /** Filterable.rules refuses a rules read the SDKs leave out, for every generator alike. */
    @Test
    void aRulesReadLeftOutOfTheSdksIsRefused() {
        Model m = withSearch(CUSTOM);
        Model internal = m.toBuilder().addShape(m.expectShape(ShapeId.from("ai.caitlyn.v3#GetTestThingFilterRules")).asOperationShape().orElseThrow()
                .toBuilder().addTrait(new software.amazon.smithy.model.traits.DynamicTrait(
                        ShapeId.from("ai.caitlyn.traits#stability"), Node.from("internal"))).build()).build();
        CodegenException e = assertThrows(CodegenException.class, () -> generate(internal));
        assertTrue(e.getMessage().contains("rules read ai.caitlyn.v3#GetTestThingFilterRules is left out of the SDKs"), e.getMessage());
    }
}

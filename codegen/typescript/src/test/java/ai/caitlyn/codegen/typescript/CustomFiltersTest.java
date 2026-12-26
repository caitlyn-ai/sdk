package ai.caitlyn.codegen.typescript;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import ai.caitlyn.codegen.model.PreparedModel;
import java.util.List;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.build.MockManifest;
import software.amazon.smithy.build.PluginContext;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.node.Node;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.ShapeId;
import software.amazon.smithy.typescript.codegen.TypeScriptClientCodegenPlugin;

/**
 * Custom filters (PROTOCOL.md 18) in the TypeScript client: the member that carries them is typed CustomFilters, and
 * the SDK plugin is told each operation's member and rules read. Generated from the repository's model with one
 * inline operation that has a custom part.
 */
class CustomFiltersTest {

    static final ShapeId SERVICE = ShapeId.from("ai.caitlyn.v3#Caitlyn");
    static Model base;

    @BeforeAll
    static void load() {
        base = Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap();
    }

    static final String CUSTOM = """
            @ai.caitlyn.traits#filterable(
                custom: { path: "metadata", member: "filters", rules: "ai.caitlyn.v3#GetTestThingFilterRules" }
            )""";

    /** The repository's model with SearchTestThings, whose custom filters go in `filters`, and its rules read. */
    static Model withCustomFilters() {
        return withSearch(CUSTOM);
    }

    /** The repository's model with SearchTestThings under the given @filterable (or none), and its rules read. */
    static Model withSearch(String filterable) {
        String search = """
                $version: "2"
                namespace ai.caitlyn.v3

                @readonly
                @ai.caitlyn.traits#clientMethod(namespace: "testThings", name: "search")
                %s
                @http(method: "GET", uri: "/v3/test-things/{thingId}/search")
                operation SearchTestThings {
                    input := {
                        @required @httpLabel thingId: String
                        @httpQuery("q") q: String
                        @httpQueryParams filters: TestFilterParams
                    }
                    output := { @required items: TestThingList }
                }

                @readonly
                @ai.caitlyn.traits#clientMethod(namespace: "testThings", name: "filterRules")
                @http(method: "GET", uri: "/v3/test-things/{thingId}/filter-rules")
                operation GetTestThingFilterRules {
                    input := { @required @httpLabel thingId: String }
                    output := { @required @httpPayload rules: TestRules }
                }

                structure TestRules { fields: TestThingList }
                map TestFilterParams { key: String, value: String }
                list TestThingList { member: String }
                """.formatted(filterable);
        Model added = Model.assembler().discoverModels().disableValidation().addModel(base).addUnparsedModel("search.smithy", search).assemble().unwrap();
        ServiceShape service = added.expectShape(SERVICE, ServiceShape.class).toBuilder()
                .addOperation(ShapeId.from("ai.caitlyn.v3#SearchTestThings"))
                .addOperation(ShapeId.from("ai.caitlyn.v3#GetTestThingFilterRules")).build();
        return added.toBuilder().addShape(service).build();
    }

    static MockManifest generate(Model model) {
        MockManifest manifest = new MockManifest();
        PluginContext context = PluginContext.builder()
                .model(model)
                .fileManifest(manifest)
                .settings(Node.objectNodeBuilder()
                        .withMember("service", SERVICE.toString())
                        .withMember("package", "@caitlyn-ai/sdk")
                        .withMember("packageVersion", "0.0.0")
                        .withMember("protocol", CaitlynTypeScriptIntegration.PROTOCOL.toString())
                        .withMember("requiredMemberMode", "strict")
                        .build())
                .build();
        new TypeScriptClientCodegenPlugin().execute(context);
        return manifest;
    }

    @Test
    void theFiltersEntryNamesTheMemberTheRulesReadAndItsLabels() {
        Model model = withCustomFilters();
        // The repository's own entries (it has custom filters of its own), and the test search's
        List<String> expected = new java.util.ArrayList<>(CaitlynTypeScriptIntegration.filterEntries(base, base.expectShape(SERVICE, ServiceShape.class)));
        expected.add("SearchTestThings|filters|/v3/test-things/{thingId}/filter-rules|thingId");
        assertEquals(new java.util.TreeSet<>(expected),
                new java.util.TreeSet<>(CaitlynTypeScriptIntegration.filterEntries(model, model.expectShape(SERVICE, ServiceShape.class))));
    }

    /** The repository's entries are exactly its operations whose @filterable has a custom part, one each. */
    @Test
    void theRepositorysEntriesAreItsOperationsWithACustomPart() {
        java.util.Set<String> withCustom = base.getOperationShapes().stream()
                .filter(op -> op.findTrait(ShapeId.from("ai.caitlyn.traits#filterable"))
                        .map(t -> t.toNode().expectObjectNode().getMember("custom").isPresent()).orElse(false))
                .map(op -> op.getId().getName()).collect(Collectors.toCollection(java.util.TreeSet::new));
        List<String> entries = CaitlynTypeScriptIntegration.filterEntries(base, base.expectShape(SERVICE, ServiceShape.class));
        assertEquals(withCustom, entries.stream().map(e -> e.split("\\|")[0]).collect(Collectors.toCollection(java.util.TreeSet::new)), entries.toString());
        assertEquals(withCustom.size(), entries.size(), entries.toString());
    }

    @Test
    void theMemberIsTypedCustomFiltersAndThePluginIsToldItsRules() {
        MockManifest manifest = generate(withCustomFilters());
        String input = manifest.getFileString("src/commands/SearchTestThingsCommand.ts")
                .or(() -> manifest.getFiles().stream().map(p -> manifest.getFileString(p).orElse(""))
                        .filter(s -> s.contains("interface SearchTestThingsInput")).findFirst())
                .orElseThrow();
        String models = manifest.getFiles().stream().map(p -> manifest.getFileString(p).orElse(""))
                .filter(s -> s.contains("interface SearchTestThingsInput")).collect(Collectors.joining("\n"));
        assertTrue(models.contains("filters?: CustomFilters"), models.isEmpty() ? input : models);
        assertTrue(models.contains("import { CustomFilters } from \"@caitlyn-ai/sdk-core\"")
                || models.contains("import type { CustomFilters } from \"@caitlyn-ai/sdk-core\""), models);
        String client = manifest.getFileString("src/CaitlynClient.ts").orElseThrow();
        assertTrue(client.contains("'SearchTestThings|filters|/v3/test-things/{thingId}/filter-rules|thingId'"), client);
    }

    @Test
    void httpQueryParamsWithoutACustomPartIsRefused() {
        Throwable e = assertThrows(RuntimeException.class, () -> generate(withSearch("")));
        StringBuilder messages = new StringBuilder();
        for (Throwable t = e; t != null; t = t.getCause()) {
            messages.append(t.getMessage()).append('\n');
        }
        assertTrue(messages.toString().contains("@httpQueryParams is supported only on the member @filterable's custom.member names"), messages.toString());
    }

    /** Filterable.rules refuses a rules read the SDKs leave out, for every generator alike. */
    @Test
    void aRulesReadLeftOutOfTheSdksIsRefused() {
        Model m = withCustomFilters();
        Model internal = m.toBuilder().addShape(m.expectShape(ShapeId.from("ai.caitlyn.v3#GetTestThingFilterRules")).asOperationShape().orElseThrow()
                .toBuilder().addTrait(new software.amazon.smithy.model.traits.DynamicTrait(
                        ShapeId.from("ai.caitlyn.traits#stability"), Node.from("internal"))).build()).build();
        Throwable e = assertThrows(RuntimeException.class, () -> generate(internal));
        StringBuilder messages = new StringBuilder();
        for (Throwable t = e; t != null; t = t.getCause()) {
            messages.append(t.getMessage()).append('\n');
        }
        assertTrue(messages.toString().contains("rules read ai.caitlyn.v3#GetTestThingFilterRules is left out of the SDKs"), messages.toString());
    }
}

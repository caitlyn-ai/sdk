package ai.caitlyn.codegen.go;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import ai.caitlyn.codegen.model.PreparedModel;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.build.MockManifest;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.node.Node;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.ShapeId;

/**
 * Custom filters (PROTOCOL.md 18): the member {@code @filterable}'s {@code custom.member} names is a *CustomFilters, and
 * the request hands its clauses to the runtime with the rules read's path, its labels filled from the call.
 */
class CustomFiltersTest {

    static final ShapeId SERVICE = ShapeId.from("ai.caitlyn.v3#Caitlyn");

    /** The repository's model with an area whose search takes custom filters, given as {@code filterable}. */
    static Model withSearch(String filterable, String filtersMember) {
        Model base = Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap();
        String area = """
                $version: "2"
                namespace ai.caitlyn.v3

                @ai.caitlyn.traits#scope(collection: "testAreas", singular: "testArea")
                resource TestArea {
                    identifiers: { testAreaId: String }
                    operations: [SearchTestArea, GetTestAreaFilterRules]
                }

                %s
                @readonly
                @http(method: "GET", uri: "/v3/test-areas/{testAreaId}/search")
                operation SearchTestArea {
                    input := {
                        @required @httpLabel testAreaId: String
                        @required @httpQuery("q") q: String
                        %s
                    }
                    output := { items: TestItems }
                }

                @ai.caitlyn.traits#clientMethod(name: "filterRules")
                @readonly
                @http(method: "GET", uri: "/v3/test-areas/{testAreaId}/filter-rules")
                operation GetTestAreaFilterRules {
                    input := { @required @httpLabel testAreaId: String }
                    output := { name: String }
                }

                list TestItems { member: TestItem }
                structure TestItem { metadata: TestMetadata }
                map TestMetadata { key: String, value: String }
                map TestFilterParams { key: String, value: String }
                """.formatted(filterable, filtersMember);
        Model added = Model.assembler().discoverModels().disableValidation().addModel(base).addUnparsedModel("area.smithy", area).assemble().unwrap();
        ServiceShape service = added.expectShape(SERVICE, ServiceShape.class).toBuilder().addResource(ShapeId.from("ai.caitlyn.v3#TestArea")).build();
        return added.toBuilder().addShape(service).build();
    }

    static final String CUSTOM = "@ai.caitlyn.traits#filterable(custom: {path: \"metadata\", member: \"filters\", rules: \"ai.caitlyn.v3#GetTestAreaFilterRules\"})";
    static final String MEMBER = "@httpQueryParams filters: TestFilterParams";

    /** The repository's model on its own, as the generators read it. */
    static Model repositoryModel() {
        return Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap();
    }

    static long count(String code, String word) {
        return code.split(java.util.regex.Pattern.quote(word), -1).length - 1L;
    }

    static String all(MockManifest out) {
        return out.getFiles().stream().sorted().map(p -> out.getFileString(p).orElse("")).collect(Collectors.joining("\n"));
    }

    @Test
    void theMemberIsCustomFiltersAndTheRequestHandsThemToTheRuntime() {
        MockManifest out = ErrorMembersTest.generate(withSearch(CUSTOM, MEMBER));
        String code = all(out);
        assertTrue(code.contains("\tFilters *CustomFilters `json:\"-\"`\n"), code);
        assertTrue(code.contains("\t// Sent as filter[<field>][<operator>] query parameters in the order added, once checked against the filter rules "
                + "GetTestAreaFilterRules gives (built with NewFilters).\n"), code);
        assertTrue(code.contains("\tif in.Filters != nil {\n\t\treq.Filters = in.Filters.Clauses()\n"
                + "\t\treq.FilterRulesPath = \"/v3/test-areas/\" + core.PathLabel(in.TestAreaID) + \"/filter-rules\"\n"
                + "\t\treq.FilterRulesOperation = \"GetTestAreaFilterRules\"\n\t}\n"), code);
        String options = out.getFileString("options.go").orElseThrow();
        assertTrue(options.contains("type CustomFilters = core.CustomFilters\n"), options);
        assertTrue(options.contains("func NewFilters() *CustomFilters { return core.NewFilters() }\n"), options);
    }

    @Test
    void theOldMapFormHasNoCustomFilters() {
        MockManifest out = ErrorMembersTest.generate(withSearch("@ai.caitlyn.traits#filterable(name: [\"eq\"])", ""));
        // Nothing beyond what the repository's model makes on its own, which has custom filters of its own
        String code = all(out), repository = all(ErrorMembersTest.generate(repositoryModel()));
        assertEquals(count(repository, "FilterRulesPath"), count(code, "FilterRulesPath"));
        assertEquals(count(repository, "CustomFilters"), count(code, "CustomFilters"));
    }

    @Test
    void queryParamsWithoutCustomFiltersAreRefused() {
        CodegenException e = assertThrows(CodegenException.class, () -> ErrorMembersTest.generate(withSearch("", MEMBER)));
        assertTrue(e.getMessage().contains("@httpQueryParams is supported only on the member @filterable's custom.member names"), e.getMessage());
    }

    /** Filterable.rules refuses a rules read the SDKs leave out, for every generator alike. */
    @Test
    void aRulesReadLeftOutOfTheSdksIsRefused() {
        Model m = withSearch(CUSTOM, MEMBER);
        Model internal = m.toBuilder().addShape(m.expectShape(ShapeId.from("ai.caitlyn.v3#GetTestAreaFilterRules")).asOperationShape().orElseThrow()
                .toBuilder().addTrait(new software.amazon.smithy.model.traits.DynamicTrait(
                        ShapeId.from("ai.caitlyn.traits#stability"), Node.from("internal"))).build()).build();
        CodegenException e = assertThrows(CodegenException.class, () -> ErrorMembersTest.generate(internal));
        assertTrue(e.getMessage().contains("rules read ai.caitlyn.v3#GetTestAreaFilterRules is left out of the SDKs"), e.getMessage());
    }
}

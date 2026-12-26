package ai.caitlyn.codegen.rust;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import ai.caitlyn.codegen.model.PreparedModel;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.build.MockManifest;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.ShapeId;

/**
 * Custom filters (PROTOCOL.md 18): the member {@code @filterable}'s {@code custom.member} names is the runtime's
 * {@code CustomFilters}, and the request hands them to the runtime with the rules read's path, its labels filled from
 * the call, which checks and sends them.
 */
class CustomFiltersTest {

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
        ServiceShape service = added.expectShape(ClientNamesTest.SERVICE, ServiceShape.class).toBuilder()
                .addResource(ShapeId.from("ai.caitlyn.v3#TestArea")).build();
        return added.toBuilder().addShape(service).build();
    }

    static final String CUSTOM = "@ai.caitlyn.traits#filterable(custom: {path: \"metadata\", member: \"filters\", rules: \"ai.caitlyn.v3#GetTestAreaFilterRules\"})";
    static final String MEMBER = "@httpQueryParams filters: TestFilterParams";

    @Test
    void theMemberIsCustomFiltersAndTheRequestHandsThemToTheRuntime() {
        MockManifest out = ClientNamesTest.generate(withSearch(CUSTOM, MEMBER));
        String ops = out.getFileString("src/operations.rs").orElseThrow();
        assertTrue(ops.contains("    pub filters: Option<rt::CustomFilters>,\n"), ops);
        assertTrue(ops.contains("    pub fn filters(mut self, v: impl Into<rt::CustomFilters>) -> Self {\n        self.input.filters = Some(v.into());\n"), ops);
        assertTrue(ops.contains("    req.query(\"q\", input.q.to_string());\n"
                + "    if let Some(v) = &input.filters {\n"
                + "        req.custom_filters(&OP_GET_TEST_AREA_FILTER_RULES, [\"/v3/test-areas/\", &rt::path_label(&input.test_area_id), \"/filter-rules\"].concat(), v);\n"
                + "    }\n"), ops);
        String lib = out.getFileString("src/lib.rs").orElseThrow();
        assertTrue(lib.contains("pub use caitlyn_sdk_core::{CustomFilters, FilterValue};\n"), lib);
    }

    @Test
    void theOldMapFormHasNoCustomFilters() {
        MockManifest out = ClientNamesTest.generate(withSearch("@ai.caitlyn.traits#filterable(name: [\"eq\"])", ""));
        // Nothing beyond what the repository's model makes on its own, which has custom filters of its own
        MockManifest repository = ClientNamesTest.generate(Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap());
        assertEquals(count(repository, "src/operations.rs", "custom_filters"), count(out, "src/operations.rs", "custom_filters"));
        assertEquals(count(repository, "src/lib.rs", "CustomFilters"), count(out, "src/lib.rs", "CustomFilters"));
    }

    static long count(MockManifest out, String file, String word) {
        return out.getFileString(file).orElseThrow().split(java.util.regex.Pattern.quote(word), -1).length - 1L;
    }

    @Test
    void queryParamsWithoutCustomFiltersAreRefused() {
        CodegenException e = assertThrows(CodegenException.class, () -> ClientNamesTest.generate(withSearch("", MEMBER)));
        assertTrue(e.getMessage().contains("is supported only on the member @filterable's custom.member names"), e.getMessage());
    }

    @Test
    void aRulesReadLeftOutOfTheSdkIsRefused() {
        Model m = withSearch(CUSTOM, MEMBER);
        Model internal = m.toBuilder().addShape(m.expectShape(ShapeId.from("ai.caitlyn.v3#GetTestAreaFilterRules")).asOperationShape().orElseThrow()
                .toBuilder().addTrait(new software.amazon.smithy.model.traits.DynamicTrait(
                        ShapeId.from("ai.caitlyn.traits#stability"), software.amazon.smithy.model.node.Node.from("internal"))).build()).build();
        CodegenException e = assertThrows(CodegenException.class, () -> ClientNamesTest.generate(internal));
        assertTrue(e.getMessage().contains("is left out of the SDK"), e.getMessage());
    }
}

package ai.caitlyn.codegen.cli;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import ai.caitlyn.codegen.model.PreparedModel;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.node.Node;
import software.amazon.smithy.model.node.ObjectNode;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.ShapeId;

/**
 * @filterable in the command manifest (PROTOCOL.md 18): written as {fields, custom} whichever form the model has, the
 * custom part with its rules read's path and labels, and the custom-filters member as a queryParams member.
 */
class CommandManifestFiltersTest {

    static ObjectNode search(String filterable, String filtersMember) {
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
                @ai.caitlyn.traits#noPermission
                @http(method: "GET", uri: "/v3/test-areas/{testAreaId}/search")
                operation SearchTestArea {
                    input := {
                        @required @httpLabel testAreaId: String
                        @httpQuery("filter[status][eq]") status: String
                        %s
                    }
                    output := { items: TestItems }
                }

                @readonly
                @ai.caitlyn.traits#noPermission
                @http(method: "GET", uri: "/v3/test-areas/{testAreaId}/filter-rules")
                operation GetTestAreaFilterRules {
                    input := { @required @httpLabel testAreaId: String }
                    output := { name: String }
                }

                list TestItems { member: TestItem }
                structure TestItem { status: String, metadata: TestMetadata }
                map TestMetadata { key: String, value: String }
                map TestFilterParams { key: String, value: String }
                """.formatted(filterable, filtersMember);
        Model added = Model.assembler().discoverModels().disableValidation().addModel(base).addUnparsedModel("area.smithy", area).assemble().unwrap();
        ServiceShape service = added.expectShape(ShapeId.from("ai.caitlyn.v3#Caitlyn"), ServiceShape.class).toBuilder()
                .addResource(ShapeId.from("ai.caitlyn.v3#TestArea")).build();
        Model model = added.toBuilder().addShape(service).build();
        return new CommandManifest(model, service, "0.0.0").toNode().expectObjectMember("operations").expectObjectMember("SearchTestArea");
    }

    static final String MEMBER = "@httpQueryParams filters: TestFilterParams";

    @Test
    void theOldMapIsWrittenAsFields() {
        ObjectNode op = search("@ai.caitlyn.traits#filterable(status: [\"eq\"])", "");
        assertEquals(Node.parse("{\"fields\": {\"status\": [\"eq\"]}}"), op.expectObjectMember("filterable"));
    }

    @Test
    void theStructureWithoutCustomFilters() {
        ObjectNode op = search("@ai.caitlyn.traits#filterable(fields: {status: [\"eq\"]})", "");
        assertEquals(Node.parse("{\"fields\": {\"status\": [\"eq\"]}}"), op.expectObjectMember("filterable"));
    }

    @Test
    void customFiltersCarryTheirRulesReadAndMember() {
        ObjectNode op = search("@ai.caitlyn.traits#filterable(fields: {status: [\"eq\"]}, custom: {path: \"metadata\", member: \"filters\", "
                + "rules: \"ai.caitlyn.v3#GetTestAreaFilterRules\"})", MEMBER);
        assertEquals(Node.parse("""
                {"fields": {"status": ["eq"]}, "custom": {"path": "metadata", "member": "filters", "rules": "GetTestAreaFilterRules",
                 "rulesPath": "/v3/test-areas/{testAreaId}/filter-rules", "rulesLabels": ["testAreaId"]}}"""), op.expectObjectMember("filterable"));
        ObjectNode filters = op.expectArrayMember("input").getElements().stream().map(Node::expectObjectNode)
                .filter(m -> m.expectStringMember("name").getValue().equals("filters")).findFirst().orElseThrow();
        assertEquals("queryParams", filters.expectStringMember("location").getValue());
        assertEquals("filter", filters.expectStringMember("wire").getValue());
    }

    @Test
    void customFiltersOnlyNeedNoFixedFields() {
        ObjectNode op = search("@ai.caitlyn.traits#filterable(custom: {path: \"metadata\", member: \"filters\", rules: \"ai.caitlyn.v3#GetTestAreaFilterRules\"})", MEMBER);
        assertEquals(Node.objectNode(), op.expectObjectMember("filterable").expectObjectMember("fields"));
    }

    @Test
    void queryParamsWithoutCustomFiltersAreRefused() {
        CodegenException e = assertThrows(CodegenException.class, () -> search("", MEMBER));
        assertTrue(e.getMessage().contains("@httpQueryParams"), e.getMessage());
    }
}

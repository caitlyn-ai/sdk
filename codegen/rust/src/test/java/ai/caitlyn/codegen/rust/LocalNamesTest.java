package ai.caitlyn.codegen.rust;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import ai.caitlyn.codegen.model.PreparedModel;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.ShapeId;

/**
 * A model member keeps its name even where it meets the generated code's own locals: a header-bound output member is
 * read into a prefixed local, and a positional member the scope method could not take is refused, never renamed.
 */
class LocalNamesTest {

    /** The repository's model with a top-level area whose read takes {@code input} and returns {@code output}. */
    static Model withArea(String input, String output) {
        Model base = Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap();
        String area = """
                $version: "2"
                namespace ai.caitlyn.v3

                @ai.caitlyn.traits#scope(collection: "testArea")
                resource TestArea { read: GetTestArea }

                @readonly
                @http(method: "GET", uri: "/v3/test-area")
                operation GetTestArea {
                    input := { %s }
                    output := { %s }
                }
                """.formatted(input, output);
        Model added = Model.assembler().discoverModels().disableValidation().addModel(base).addUnparsedModel("area.smithy", area).assemble().unwrap();
        ServiceShape service = added.expectShape(ClientNamesTest.SERVICE, ServiceShape.class).toBuilder()
                .addResource(ShapeId.from("ai.caitlyn.v3#TestArea")).build();
        return added.toBuilder().addShape(service).build();
    }

    @Test
    void aHeaderMemberNamedLikeTheReadersLocalsKeepsItsName() {
        String ops = ClientNamesTest.generate(withArea("", "name: String\n @httpHeader(\"X-Test-Out\") out: String\n @httpHeader(\"X-Test-Resp\") resp: String"))
                .getFileString("src/operations.rs").orElseThrow();
        assertTrue(ops.contains("    let header_out = resp.header(\"x-test-out\");\n"), ops);
        assertTrue(ops.contains("    let header_resp = resp.header(\"x-test-resp\");\n"), ops);
        assertTrue(ops.contains("    out.out = header_out;\n"), ops);
        assertTrue(ops.contains("    out.resp = header_resp;\n"), ops);
        String types = ClientNamesTest.generate(withArea("", "name: String\n @httpHeader(\"X-Test-Out\") out: String"))
                .getFileString("src/types.rs").orElseThrow();
        assertEquals(1, ClientNamesTest.count(types, "\n    pub out: Option<String>,"), "the member is `out`, not `out_`");
    }

    @Test
    void aPositionalMemberNamedLikeTheScopeMethodsOwnInputIsRefused() {
        CodegenException e = assertThrows(CodegenException.class,
                () -> ClientNamesTest.generate(withArea("@required @httpQuery(\"input\") input: String", "name: String")));
        assertTrue(e.getMessage().contains("positional member input clashes with the generated method's own input"), e.getMessage());
    }

    @Test
    void aPositionalMemberNamedFileIsTakenWhereTheMethodTakesNoFile() {
        String scope = ClientNamesTest.generate(withArea("@required @httpQuery(\"file\") file: String", "name: String"))
                .getFileString("src/scope.rs").orElseThrow();
        assertTrue(scope.contains("(&self, file: impl Into<String>) -> GetTestAreaRequest {"), scope);
        assertTrue(scope.contains("        input.file = file.into();\n"), scope);
    }

    @Test
    void twoHeaderMembersReadIntoOneLocalAreRefused() {
        CodegenException e = assertThrows(CodegenException.class, () -> ClientNamesTest.generate(
                withArea("", "name: String\n @httpHeader(\"X-A\") fooBar: String\n @httpHeader(\"X-B\") foo_bar: String")));
        assertTrue(e.getMessage().contains("two header members of GetTestArea would both be read into header_foo_bar"), e.getMessage());
    }
}

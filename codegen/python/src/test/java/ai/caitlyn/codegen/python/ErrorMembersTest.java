package ai.caitlyn.codegen.python;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import ai.caitlyn.codegen.model.PreparedModel;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import software.amazon.smithy.build.MockManifest;
import software.amazon.smithy.build.PluginContext;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.node.Node;
import software.amazon.smithy.model.shapes.ShapeId;
import software.amazon.smithy.model.shapes.StructureShape;

/** An error member named as one of CaitlynError's attributes or methods is refused: it would hide it. */
class ErrorMembersTest {

    static Model base;

    @BeforeAll
    static void load() {
        base = Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap();
    }

    @ParameterizedTest
    @ValueSource(strings = {"raw", "rawBody", "report", "members", "args"})
    void aMemberThatWouldHideCaitlynErrorsIsRefused(String member) {
        StructureShape conflict = base.expectShape(ShapeId.from("ai.caitlyn.v3#ConflictError"), StructureShape.class).toBuilder()
                .addMember(member, ShapeId.from("smithy.api#String")).build();
        Model model = base.toBuilder().addShape(conflict).build();
        CodegenException e = assertThrows(CodegenException.class, () -> new CaitlynPythonPlugin().execute(PluginContext.builder().model(model)
                .fileManifest(new MockManifest())
                .settings(Node.objectNodeBuilder().withMember("service", "ai.caitlyn.v3#Caitlyn").withMember("package", "caitlyn").build())
                .build()));
        assertEquals("ai.caitlyn.v3#ConflictError$" + member + ": a member named " + Names.member(member)
                + " clashes with CaitlynError's attribute or method", e.getMessage());
    }
}

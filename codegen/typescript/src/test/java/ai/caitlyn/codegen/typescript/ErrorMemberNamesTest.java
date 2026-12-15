package ai.caitlyn.codegen.typescript;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import ai.caitlyn.codegen.model.PreparedModel;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.shapes.ShapeId;
import software.amazon.smithy.model.shapes.StructureShape;

/** An error member named as one of CaitlynError's properties is refused: it would hide it. */
class ErrorMemberNamesTest {

    static final ShapeId SERVICE = ShapeId.from("ai.caitlyn.v3#Caitlyn");
    static Model base;

    @BeforeAll
    static void load() {
        base = Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap();
    }

    @Test
    void theRepositorysModelPasses() {
        ErrorMemberNames.check(base, SERVICE);
    }

    @ParameterizedTest
    @ValueSource(strings = {"rawBody", "rawBodyTruncated", "message", "name", "stack", "cause"})
    void aMemberThatWouldHideCaitlynErrorsIsRefused(String member) {
        StructureShape conflict = base.expectShape(ShapeId.from("ai.caitlyn.v3#ConflictError"), StructureShape.class).toBuilder()
                .addMember(member, ShapeId.from("smithy.api#String")).build();
        Model model = base.toBuilder().addShape(conflict).build();
        CodegenException e = assertThrows(CodegenException.class, () -> ErrorMemberNames.check(model, SERVICE));
        assertEquals("ai.caitlyn.v3#ConflictError$" + member + ": a member named " + member + " clashes with CaitlynError's property", e.getMessage());
    }
}

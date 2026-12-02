package ai.caitlyn.codegen.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Path;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.knowledge.OperationIndex;
import software.amazon.smithy.model.shapes.MemberShape;
import software.amazon.smithy.model.shapes.ShapeId;
import software.amazon.smithy.model.shapes.StructureShape;
import software.amazon.smithy.model.traits.RequiredTrait;

/** The optional members a method still takes positionally, on the repository's own model (model/model.json). */
class PrimaryMembersTest {

    static Model model;

    @BeforeAll
    static void load() {
        model = Model.assembler().discoverModels().addImport(Path.of("../../model/model.json")).assemble().unwrap();
    }

    static ShapeId op(String name) {
        return ShapeId.from("ai.caitlyn.v3#" + name);
    }

    @Test
    void sendAndSaveKeepTheirSubject() {
        assertEquals("message", PrimaryMembers.optional(model, op("SendMessage")).orElseThrow().getMemberName());
        assertEquals("name", PrimaryMembers.optional(model, op("SaveDraftVersion")).orElseThrow().getMemberName());
        assertTrue(PrimaryMembers.optional(model, op("GetAgent")).isEmpty(), "an operation not listed has none");
    }

    /** SendMessage with its message changed by {@code change}. */
    static Model withMessage(java.util.function.UnaryOperator<StructureShape.Builder> change) {
        StructureShape in = OperationIndex.of(model).expectInputShape(op("SendMessage"));
        return model.toBuilder().addShape(change.apply(in.toBuilder()).build()).build();
    }

    @Test
    void anEntryForARequiredMemberFails() {
        Model required = withMessage(b -> {
            MemberShape m = b.build().getMember("message").orElseThrow();
            return b.addMember(m.toBuilder().addTrait(new RequiredTrait()).build());
        });
        CodegenException e = assertThrows(CodegenException.class, () -> PrimaryMembers.optional(required, op("SendMessage")));
        assertEquals("ai.caitlyn.v3#SendMessageInput$message is required: it is positional without PrimaryMembers, so remove it from there",
                e.getMessage());
    }

    @Test
    void theRepositorysModelValidates() {
        PrimaryMembers.validate(model);
    }

    @Test
    void validateFailsForAnEntryWhoseOperationIsGone() {
        Model gone = model.toBuilder().removeShape(op("SaveDraftVersion")).build();
        CodegenException e = assertThrows(CodegenException.class, () -> PrimaryMembers.validate(gone));
        assertEquals("PrimaryMembers names SaveDraftVersion, which the model has no operation called: remove it", e.getMessage());
    }

    @Test
    void validateFailsForARequiredMember() {
        Model required = withMessage(b -> {
            MemberShape m = b.build().getMember("message").orElseThrow();
            return b.addMember(m.toBuilder().addTrait(new RequiredTrait()).build());
        });
        assertThrows(CodegenException.class, () -> PrimaryMembers.validate(required));
    }

    @Test
    void anEntryForAMissingMemberFails() {
        Model missing = withMessage(b -> b.removeMember("message"));
        CodegenException e = assertThrows(CodegenException.class, () -> PrimaryMembers.optional(missing, op("SendMessage")));
        assertEquals("ai.caitlyn.v3#SendMessage has no input member message: remove it from PrimaryMembers", e.getMessage());
    }
}

package ai.caitlyn.codegen.go;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import ai.caitlyn.codegen.model.PreparedModel;
import java.util.function.Consumer;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.build.MockManifest;
import software.amazon.smithy.build.PluginContext;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.node.Node;
import software.amazon.smithy.model.shapes.ListShape;
import software.amazon.smithy.model.shapes.ShapeId;
import software.amazon.smithy.model.shapes.StructureShape;
import software.amazon.smithy.model.traits.DocumentationTrait;
import software.amazon.smithy.model.traits.HttpHeaderTrait;
import software.amazon.smithy.model.traits.RequiredTrait;

/**
 * An error shape's members beyond the problem-details fields (the repository's model, with members added to
 * ConflictError) are typed fields on its error, decoded from the problem body.
 */
class ErrorMembersTest {

    static final ShapeId CONFLICT = ShapeId.from("ai.caitlyn.v3#ConflictError");
    static Model base;

    @BeforeAll
    static void load() {
        base = Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap();
    }

    /** The repository's model with ConflictError given the members {@code more} adds. */
    static Model withConflictMembers(Consumer<StructureShape.Builder> more) {
        StructureShape blocker = StructureShape.builder().id("ai.caitlyn.v3#TestBlocker")
                .addMember("id", ShapeId.from("smithy.api#String"), m -> m.addTrait(new RequiredTrait()))
                .addMember("title", ShapeId.from("smithy.api#String"))
                .build();
        ListShape blockers = ListShape.builder().id("ai.caitlyn.v3#TestBlockerList").member(blocker.getId()).build();
        StructureShape.Builder conflict = base.expectShape(CONFLICT, StructureShape.class).toBuilder();
        more.accept(conflict);
        return base.toBuilder().addShapes(blocker, blockers, conflict.build()).build();
    }

    static MockManifest generate(Model model) {
        MockManifest manifest = new MockManifest();
        new CaitlynGoPlugin().execute(PluginContext.builder().model(model).fileManifest(manifest)
                .settings(Node.objectNodeBuilder().withMember("service", "ai.caitlyn.v3#Caitlyn").build())
                .build());
        return manifest;
    }

    @Test
    void membersAreTypedFieldsDecodedFromTheBody() {
        MockManifest out = generate(withConflictMembers(c -> c
                .addMember("blockers", ShapeId.from("ai.caitlyn.v3#TestBlockerList"), m -> m.addTrait(new DocumentationTrait("What blocks it.")))
                .addMember("blockerCount", ShapeId.from("smithy.api#Integer"))));
        String errors = out.getFileString("errors.go").orElseThrow();
        assertTrue(errors.contains("type ConflictError struct {\n\t*core.APIError\n"), errors);
        assertTrue(errors.contains("\t// What blocks it.\n"), errors);
        assertTrue(errors.contains("\tBlockers []TestBlocker\n"), errors);
        // A scalar is a pointer, so an absent member is nil, not zero.
        assertTrue(errors.contains("\tBlockerCount *int32\n"), errors);
        // Members the model already gives ConflictError come first; the test's are read the same way.
        assertTrue(errors.contains("func newConflictError(e *core.APIError) *ConflictError {\n\terr := &ConflictError{APIError: e}\n"), errors);
        assertTrue(errors.contains("\tcore.DecodeMember(e, \"blockers\", &err.Blockers)\n\tcore.DecodeMember(e, \"blockerCount\", &err.BlockerCount)\n"
                + "\treturn err\n}\n"), errors);
        // Errors without members of their own are as they were.
        assertTrue(errors.contains("type NotFoundError struct{ *core.APIError }\n"), errors);
        String client = out.getFileString("client.go").orElseThrow();
        assertTrue(client.contains("\tcase 409:\n\t\treturn newConflictError(e)\n"), client);
        assertTrue(client.contains("\tcase 404:\n\t\treturn &NotFoundError{e}\n"), client);
        assertTrue(out.getFileString("types.go").orElseThrow().contains("type TestBlocker struct {"), "the member's structure is generated");
    }

    @Test
    void aMemberThatWouldHideAnAPIErrorFieldIsRefused() {
        CodegenException e = assertThrows(CodegenException.class, () -> generate(withConflictMembers(c -> c
                .addMember("cause", ShapeId.from("smithy.api#String")))));
        assertEquals("ai.caitlyn.v3#ConflictError$cause: a member named Cause clashes with the embedded *Error", e.getMessage());
    }

    @Test
    void aHeaderBoundMemberIsNotSupportedYet() {
        CodegenException e = assertThrows(CodegenException.class, () -> generate(withConflictMembers(c -> c
                .addMember("lockedBy", ShapeId.from("smithy.api#String"), m -> m.addTrait(new HttpHeaderTrait("Locked-By"))))));
        assertEquals("ai.caitlyn.v3#ConflictError$lockedBy: header-bound error members beyond Retry-After are not supported yet", e.getMessage());
    }
}

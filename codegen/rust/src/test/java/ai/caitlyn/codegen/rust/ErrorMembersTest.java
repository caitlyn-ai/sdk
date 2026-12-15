package ai.caitlyn.codegen.rust;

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
 * ConflictError) make its variant a struct of its own: the problem details, which it derefs to, and each member as a
 * typed field decoded from the problem body.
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
        new CaitlynRustPlugin().execute(PluginContext.builder().model(model).fileManifest(manifest)
                .settings(Node.objectNodeBuilder().withMember("service", "ai.caitlyn.v3#Caitlyn").build())
                .build());
        return manifest;
    }

    @Test
    void membersMakeTheVariantAStructDecodedFromTheBody() {
        MockManifest out = generate(withConflictMembers(c -> c
                .addMember("blockers", ShapeId.from("ai.caitlyn.v3#TestBlockerList"), m -> m.addTrait(new DocumentationTrait("What blocks it.")))
                .addMember("blockerCount", ShapeId.from("smithy.api#Integer"), m -> m.addTrait(new RequiredTrait()))));
        String error = out.getFileString("src/error.rs").orElseThrow();
        assertTrue(error.contains("use crate::types::*;\n"), error);
        assertTrue(error.contains("    Conflict(Box<ConflictError>),\n"), error);
        assertTrue(error.contains("    NotFound(Box<rt::ApiError>),\n"), "errors without members of their own are as they were");
        assertTrue(error.contains("pub struct ConflictError {\n    /// The problem details.\n    pub api: rt::ApiError,\n"), error);
        assertTrue(error.contains("    /// What blocks it.\n"), error);
        assertTrue(error.contains("    pub blockers: Option<Vec<TestBlocker>>,\n"), error);
        // Even a required member is an Option: any body may lack it (a proxy's error page has none).
        assertTrue(error.contains("    pub blocker_count: Option<i32>,\n"), error);
        assertTrue(error.contains("            blockers: api.member(\"blockers\"),\n            blocker_count: api.member(\"blockerCount\"),\n            api,\n"), error);
        assertTrue(error.contains("impl std::ops::Deref for ConflictError {\n    type Target = rt::ApiError;\n"), error);
        assertTrue(error.contains("            Error::Conflict(e) => Some(&e.api),\n"), error);
        assertTrue(error.contains("                    409 => Error::Conflict(Box::new(ConflictError::new(*a))),\n"), error);
        assertTrue(error.contains("                    404 => Error::NotFound(a),\n"), error);
        assertTrue(out.getFileString("src/lib.rs").orElseThrow().contains("pub use error::{ConflictError, Error, ErrorCode};\n"));
    }

    @Test
    void withoutMembersNothingChanges() {
        // The repository's model with no error that has members of its own: every variant boxes the problem details.
        StructureShape plain = base.expectShape(CONFLICT, StructureShape.class).toBuilder().clearMembers().build();
        StructureShape original = base.expectShape(CONFLICT, StructureShape.class);
        for (var m : original.getAllMembers().values()) {
            if (m.getMemberName().equals("retryAfterSeconds")) {
                plain = plain.toBuilder().addMember(m).build();
            }
        }
        String error = generate(base.toBuilder().addShape(plain).build()).getFileString("src/error.rs").orElseThrow();
        assertTrue(error.contains("    Conflict(Box<rt::ApiError>),\n"), error);
        assertTrue(!error.contains("use crate::types::*;"), "no unused import");
        assertTrue(!error.contains("pub struct ConflictError"), error);
    }

    @Test
    void aMemberThatWouldHideTheProblemDetailsIsRefused() {
        for (String member : new String[] {"raw", "source", "rawBody", "rawBodyTruncated"}) {
            CodegenException e = assertThrows(CodegenException.class, () -> generate(withConflictMembers(c -> c
                    .addMember(member, ShapeId.from("smithy.api#String")))));
            String field = Names.snake(member);
            assertEquals("ai.caitlyn.v3#ConflictError$" + member + ": a member named " + field
                    + " clashes with the problem details' field, which the error derefs to", e.getMessage());
        }
    }

    @Test
    void aHeaderBoundMemberIsNotSupportedYet() {
        CodegenException e = assertThrows(CodegenException.class, () -> generate(withConflictMembers(c -> c
                .addMember("lockedBy", ShapeId.from("smithy.api#String"), m -> m.addTrait(new HttpHeaderTrait("Locked-By"))))));
        assertEquals("ai.caitlyn.v3#ConflictError$lockedBy: header-bound error members beyond Retry-After are not supported yet", e.getMessage());
    }
}

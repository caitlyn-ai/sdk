package ai.caitlyn.codegen.model;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.knowledge.OperationIndex;
import software.amazon.smithy.model.node.Node;
import software.amazon.smithy.model.shapes.MemberShape;
import software.amazon.smithy.model.shapes.OperationShape;
import software.amazon.smithy.model.shapes.ShapeId;
import software.amazon.smithy.model.traits.RequiredTrait;

/**
 * Optional members a client method still takes as its positional argument. A method's lone required member is its
 * positional argument in TypeScript, Python and Rust ({@code send(message)}); a member listed here keeps that place
 * though the model leaves it optional, so {@code send("text")} and {@code save(name)} read as they always have, and
 * leaving it out is still possible: TypeScript {@code send({ attachments })}, Python
 * {@code send(attachments=[…])}, Rust {@code send(None).attachments(…)}.
 *
 * <p>Only a member that is the call's subject belongs here: SendMessage's message, which became optional so a message
 * can carry attachments alone, and SaveDraftVersion's name, optional so the server can name the version. An entry for a
 * member the model makes required again, or no longer has, fails generation, so the list cannot go stale. Go takes
 * inputs as structs, and its Send is hand-written, so it needs no entry.
 */
public final class PrimaryMembers {
    private PrimaryMembers() {}

    /**
     * Operation name to its optional primary member, from primary-members.json beside this class. The scripts that lay
     * calls out as the SDKs take them (scripts/primary-members.mjs) read the same file.
     */
    static final Map<String, String> OPTIONAL = load();

    private static Map<String, String> load() {
        try (java.io.InputStream in = PrimaryMembers.class.getResourceAsStream("primary-members.json")) {
            if (in == null) {
                throw new IllegalStateException("primary-members.json is missing from the model-support jar");
            }
            Map<String, String> out = new java.util.TreeMap<>();
            Node.parse(new String(in.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8)).expectObjectNode().getStringMap()
                    .forEach((op, member) -> out.put(op, member.expectStringNode().getValue()));
            return java.util.Collections.unmodifiableMap(out);
        } catch (java.io.IOException e) {
            throw new java.io.UncheckedIOException(e);
        }
    }

    /**
     * Checks every entry against the model before anything is generated: its operation exists, and its member exists
     * and is optional. Each generator calls it as it starts, so a stale entry fails generation however the operation is
     * reached (or not reached) later.
     */
    public static void validate(Model model) {
        OPTIONAL.forEach((name, member) -> {
            List<OperationShape> ops = model.getOperationShapes().stream().filter(o -> o.getId().getName().equals(name)).toList();
            if (ops.isEmpty()) {
                throw new CodegenException("PrimaryMembers names " + name + ", which the model has no operation called: remove it");
            }
            ops.forEach(op -> optional(model, op));
        });
    }

    /**
     * The optional member an operation takes positionally, or empty. Fails when the model has the operation but its
     * listed member is gone or required (then it is positional anyway: remove the entry).
     */
    public static Optional<MemberShape> optional(Model model, OperationShape op) {
        String name = OPTIONAL.get(op.getId().getName());
        if (name == null) {
            return Optional.empty();
        }
        MemberShape m = OperationIndex.of(model).expectInputShape(op).getMember(name)
                .orElseThrow(() -> new CodegenException(op.getId() + " has no input member " + name + ": remove it from PrimaryMembers"));
        if (m.hasTrait(RequiredTrait.class)) {
            throw new CodegenException(m.getId() + " is required: it is positional without PrimaryMembers, so remove it from there");
        }
        return Optional.of(m);
    }

    /** Whether a member is an operation's optional primary member. */
    public static boolean isOptionalPrimary(Model model, OperationShape op, MemberShape member) {
        return optional(model, op).map(m -> m.getMemberName().equals(member.getMemberName())).orElse(false);
    }

    /** {@link #optional(Model, OperationShape)} by the operation's id. */
    public static Optional<MemberShape> optional(Model model, ShapeId op) {
        return optional(model, model.expectShape(op, OperationShape.class));
    }
}

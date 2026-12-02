package ai.caitlyn.codegen.typescript;

import ai.caitlyn.codegen.model.ProblemDetails;
import java.util.HashSet;
import java.util.Set;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.shapes.MemberShape;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.ShapeId;
import software.amazon.smithy.model.shapes.StructureShape;
import software.amazon.smithy.model.traits.ErrorTrait;

/**
 * An error shape's own members (beyond the problem-details fields) become properties of its TypeScript error class, so
 * none may take a name CaitlynError or Error already has: it would hide it. The other three generators refuse the same
 * way (Go, Rust and Python).
 */
final class ErrorMemberNames {
    private ErrorMemberNames() {}

    /** What CaitlynError (a Smithy service exception, and so an Error) has besides the problem-details fields. */
    static final Set<String> CAITLYN_ERROR_NAMES = Set.of("rawBody", "rawBodyTruncated", "message", "name", "stack", "cause",
            "$metadata", "$fault", "$response");

    static void check(Model model, ShapeId serviceId) {
        ServiceShape service = model.expectShape(serviceId, ServiceShape.class);
        Set<String> problemFields = new HashSet<>(ProblemDetails.memberNames(model, service));
        problemFields.add("retryAfterSeconds");
        for (StructureShape e : model.getStructureShapesWithTrait(ErrorTrait.class)) {
            if (!e.getId().getNamespace().equals(service.getId().getNamespace())) {
                continue;
            }
            for (MemberShape m : e.getAllMembers().values()) {
                if (!problemFields.contains(m.getMemberName()) && CAITLYN_ERROR_NAMES.contains(m.getMemberName())) {
                    throw new CodegenException(m.getId() + ": a member named " + m.getMemberName() + " clashes with CaitlynError's property");
                }
            }
        }
    }
}

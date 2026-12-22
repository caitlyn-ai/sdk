package ai.caitlyn.codegen.model;

import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.knowledge.HttpBinding;
import software.amazon.smithy.model.knowledge.HttpBindingIndex;
import software.amazon.smithy.model.knowledge.TopDownIndex;
import software.amazon.smithy.model.shapes.OperationShape;
import software.amazon.smithy.model.shapes.ServiceShape;

/** HTTP binding checks shared by the generators. */
public final class Bindings {
    private Bindings() {}

    /**
     * Fails early, naming the operation, on bindings no generator supports: {@code @httpPrefixHeaders} anywhere, and
     * {@code @httpQueryParams} on any member but the one {@code @filterable}'s {@code custom.member} names (PROTOCOL.md
     * 18), whose rules read must also be one the generators can call.
     */
    public static void checkSupported(Model model, ServiceShape service) {
        HttpBindingIndex http = HttpBindingIndex.of(model);
        for (OperationShape op : TopDownIndex.of(model).getContainedOperations(service)) {
            java.util.Optional<Filterable.Custom> custom = Filterable.custom(op);
            custom.ifPresent(c -> {
                Filterable.queryParamsMember(model, op, c);
                Filterable.rules(model, service, op, c);
            });
            for (HttpBinding b : http.getRequestBindings(op).values()) {
                if (b.getLocation() == HttpBinding.Location.PREFIX_HEADERS) {
                    throw new CodegenException(op.getId() + ": @" + b.getLocation() + " bindings are not supported yet");
                }
                if (b.getLocation() == HttpBinding.Location.QUERY_PARAMS
                        && !custom.map(c -> c.member().equals(b.getMemberName())).orElse(false)) {
                    throw new CodegenException(op.getId() + ": @httpQueryParams is supported only on the member"
                            + " @filterable's custom.member names (PROTOCOL.md 18)");
                }
            }
        }
    }
}

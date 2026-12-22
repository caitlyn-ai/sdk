package ai.caitlyn.codegen.model;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.knowledge.HttpBinding;
import software.amazon.smithy.model.knowledge.HttpBindingIndex;
import software.amazon.smithy.model.knowledge.TopDownIndex;
import software.amazon.smithy.model.node.ArrayNode;
import software.amazon.smithy.model.node.Node;
import software.amazon.smithy.model.node.ObjectNode;
import software.amazon.smithy.model.pattern.SmithyPattern;
import software.amazon.smithy.model.shapes.OperationShape;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.Shape;
import software.amazon.smithy.model.shapes.ShapeId;
import software.amazon.smithy.model.shapes.ShapeIdSyntaxException;
import software.amazon.smithy.model.traits.HttpTrait;

/**
 * An operation's {@code @filterable} (PROTOCOL.md 18): its fixed filters ({@code fields}, each bound to its own
 * {@code @httpQuery} member) and its optional custom filters ({@code custom}: the item-member path of the map whose keys
 * they name, the input member that carries them, bound with {@code @httpQueryParams}, and the operation that reads
 * their rules).
 *
 * <p>The trait was a map of field to operators before it became a structure. Until the model pull that drops it, the
 * old map is read too, as {@code fields}: a node is the structure when it has a {@code fields} or {@code custom} member
 * that is an object, which an old map (whose values are lists) never has.
 */
public record Filterable(Map<String, List<String>> fields, Optional<Custom> custom) {

    public static final ShapeId TRAIT = ShapeId.from("ai.caitlyn.traits#filterable");

    /**
     * Where custom filters apply: {@code path} is the item-member path of the map whose keys they name, {@code member}
     * the input member that carries them, {@code rules} the operation that renders their rules.
     */
    public record Custom(String path, String member, ShapeId rules) {}

    /** The operation's filters, if it has {@code @filterable}. */
    public static Optional<Filterable> of(Shape operation) {
        return CaitlynTraits.object(operation, TRAIT).map(node -> parse(operation, node));
    }

    /** The operation's custom filters, if any. */
    public static Optional<Custom> custom(Shape operation) {
        return of(operation).flatMap(Filterable::custom);
    }

    /** Whether the trait's node is the structure ({@code fields} and {@code custom}) rather than the old map. */
    public static boolean isStructure(ObjectNode node) {
        return node.getMember("fields").flatMap(Node::asObjectNode).isPresent()
                || node.getMember("custom").flatMap(Node::asObjectNode).isPresent();
    }

    static Filterable parse(Shape operation, ObjectNode node) {
        ObjectNode fields = isStructure(node) ? node.getObjectMember("fields").orElse(Node.objectNode()) : node;
        Map<String, List<String>> out = new LinkedHashMap<>();
        fields.getMembers().forEach((k, v) -> {
            List<String> ops = new ArrayList<>();
            v.asArrayNode().map(ArrayNode::getElements).orElse(List.of())
                    .forEach(e -> e.asStringNode().ifPresent(s -> ops.add(s.getValue())));
            out.put(k.getValue(), List.copyOf(ops));
        });
        Optional<Custom> custom = Optional.empty();
        if (isStructure(node)) {
            custom = node.getObjectMember("custom").map(c -> new Custom(
                    required(operation, c, "path"), required(operation, c, "member"),
                    rulesId(operation, required(operation, c, "rules"))));
        }
        return new Filterable(Map.copyOf(out), custom);
    }

    /** custom.rules as a shape id: a relative one (no namespace) is refused naming the operation and the value. */
    private static ShapeId rulesId(Shape operation, String rules) {
        try {
            return ShapeId.from(rules);
        } catch (ShapeIdSyntaxException e) {
            throw new CodegenException(operation.getId() + ": @filterable's custom.rules \"" + rules
                    + "\" is not an absolute shape id; write it with its namespace, as ai.caitlyn.v3#GetThingFilterRules", e);
        }
    }

    private static String required(Shape operation, ObjectNode custom, String member) {
        return custom.getStringMember(member).map(s -> s.getValue())
                .orElseThrow(() -> new CodegenException(operation.getId() + ": @filterable's custom has no " + member));
    }

    /**
     * The fixed filters as a node, as the command manifest writes them: the old map's form, so a reader of either model
     * finds the same thing.
     */
    public ObjectNode fieldsNode() {
        ObjectNode.Builder b = ObjectNode.builder();
        fields.entrySet().stream().sorted(Map.Entry.comparingByKey())
                .forEach(e -> b.withMember(e.getKey(), ArrayNode.fromStrings(e.getValue())));
        return b.build();
    }

    /**
     * The rules read for an operation's custom filters: its HTTP path, with {@code {label}} placeholders that each name
     * one of the calling operation's own labels (a rules read takes a subset of them), so a caller fills it from the
     * same values as the call's own path.
     */
    public record Rules(OperationShape operation, String uri, List<String> labels) {}

    /**
     * The rules read {@code custom.rules} names, checked: a {@code GET} whose path labels are all labels of the calling
     * operation, an operation of {@code service}, and, when the calling operation is in the SDKs, one the SDKs have too
     * ({@link CaitlynTraits#omittedFromSdk}), since the runtimes call it before sending. Every generator reads it here, so
     * they all refuse the same models.
     */
    public static Rules rules(Model model, ServiceShape service, OperationShape operation, Custom custom) {
        OperationShape rules = model.getShape(custom.rules()).flatMap(Shape::asOperationShape).orElseThrow(() ->
                new CodegenException(operation.getId() + ": @filterable's custom.rules names " + custom.rules() + ", which is not an operation"));
        if (!TopDownIndex.of(model).getContainedOperations(service).contains(rules)) {
            throw new CodegenException(operation.getId() + ": its custom filters' rules read " + rules.getId()
                    + " is not an operation of " + service.getId() + ", so the filters could not be checked");
        }
        if (CaitlynTraits.omittedFromSdk(rules) && !CaitlynTraits.omittedFromSdk(operation)) {
            throw new CodegenException(operation.getId() + ": its custom filters' rules read " + rules.getId()
                    + " is left out of the SDKs, so the filters could not be checked");
        }
        HttpTrait http = rules.getTrait(HttpTrait.class).orElseThrow(() ->
                new CodegenException(rules.getId() + ": a rules read needs @http"));
        if (!http.getMethod().equals("GET")) {
            throw new CodegenException(rules.getId() + ": a rules read is a GET, not " + http.getMethod());
        }
        List<String> own = labels(operation);
        List<String> labels = new ArrayList<>();
        for (SmithyPattern.Segment s : http.getUri().getLabels()) {
            if (!own.contains(s.getContent())) {
                throw new CodegenException(rules.getId() + ": its label {" + s.getContent() + "} is not a label of " + operation.getId());
            }
            labels.add(s.getContent());
        }
        return new Rules(rules, http.getUri().toString(), List.copyOf(labels));
    }

    private static List<String> labels(OperationShape operation) {
        return operation.getTrait(HttpTrait.class).map(h -> h.getUri().getLabels().stream().map(SmithyPattern.Segment::getContent).toList())
                .orElse(List.of());
    }

    /**
     * The input member {@code custom.member} names, checked: it exists and is bound with {@code @httpQueryParams}.
     */
    public static String queryParamsMember(Model model, OperationShape operation, Custom custom) {
        HttpBinding b = HttpBindingIndex.of(model).getRequestBindings(operation).get(custom.member());
        if (b == null || b.getLocation() != HttpBinding.Location.QUERY_PARAMS) {
            throw new CodegenException(operation.getId() + ": @filterable's custom.member " + custom.member()
                    + " is not an input member bound with @httpQueryParams");
        }
        return custom.member();
    }
}

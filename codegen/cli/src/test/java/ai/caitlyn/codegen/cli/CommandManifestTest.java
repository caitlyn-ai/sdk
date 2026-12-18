package ai.caitlyn.codegen.cli;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import ai.caitlyn.codegen.model.PreparedModel;
import java.util.List;
import java.util.TreeSet;
import java.util.function.UnaryOperator;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.node.Node;
import software.amazon.smithy.model.node.ObjectNode;
import software.amazon.smithy.model.shapes.ServiceShape;

/**
 * What the command manifest carries of the model's permission catalogue (metadata caitlynPermissions): each
 * operation's own scope, never the catalogue. So a change to a permission that is not used in any command (one added
 * or taken out, as the model of SDK 0.14.0-beta.10 did, even one that brings or takes a whole scope family) leaves
 * commands.json, and so the CLI's package, as it was, and no longer publishes a beta. The catalogue's scope families,
 * for the CLI's tests, are written apart (scopeFamilies).
 */
class CommandManifestTest {

    static Model base;

    @BeforeAll
    static void load() {
        base = Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap();
    }

    static ObjectNode manifest(Model model) {
        ServiceShape service = model.getServiceShapes().iterator().next();
        return new CommandManifest(model, service, "0.0.0").toNode();
    }

    static String json(Model model) {
        return Node.prettyPrintJson(manifest(model));
    }

    /** The repository's model with its catalogue's permissions (the caitlynPermissions "permissions" member) changed. */
    static Model withPermissions(UnaryOperator<ObjectNode> change) {
        ObjectNode metadata = base.getMetadataProperty("caitlynPermissions").orElseThrow().expectObjectNode();
        ObjectNode permissions = metadata.expectObjectMember("permissions");
        return base.toBuilder()
                .putMetadataProperty("caitlynPermissions", metadata.withMember("permissions", change.apply(permissions)))
                .build();
    }

    static ObjectNode grants(String scope) {
        return Node.objectNode().withMember("scope", scope);
    }

    static List<String> families(Model model) {
        ServiceShape service = model.getServiceShapes().iterator().next();
        return new CommandManifest(model, service, "0.0.0").scopeFamilies()
                .getElementsAs(n -> n.expectStringNode().getValue());
    }

    /**
     * A permission in the repository's catalogue that is not used in any command: no operation in the manifest checks
     * it.
     */
    static String unchecked() {
        ObjectNode m = manifest(base);
        String text = Node.printJson(m.expectObjectMember("operations"));
        return base.getMetadataProperty("caitlynPermissions").orElseThrow().expectObjectNode()
                .expectObjectMember("permissions").getMembers().keySet().stream().map(k -> k.getValue())
                .filter(p -> !text.contains("\"" + p + "\""))
                .findFirst().orElseThrow();
    }

    @Test
    void addingAPermissionNotUsedInACommandChangesNothing() {
        assertEquals(json(base), json(withPermissions(p -> p.withMember("test-widgets.share", grants("chat:write")))));
    }

    @Test
    void takingOutAPermissionNotUsedInACommandChangesNothing() {
        String gone = unchecked();
        assertEquals(json(base), json(withPermissions(p -> p.withoutMember(gone))), gone);
    }

    @Test
    void aPermissionThatBringsANewFamilyChangesNothingInTheManifest() {
        Model added = withPermissions(p -> p.withMember("test-widgets.read", grants("test-widgets:read")));
        assertEquals(json(base), json(added));
        assertTrue(families(added).contains("test-widgets"), "but the tests' families have it");
    }

    @Test
    void theManifestHasNoCatalogueAndTheFamiliesAreSortedOnceEach() {
        ObjectNode m = manifest(base);
        assertFalse(m.getMember("permissions").isPresent(), "commands.json carries no permission catalogue");
        assertFalse(m.getMember("scopeFamilies").isPresent(), "nor its families, which only the tests read");
        List<String> families = families(base);
        assertTrue(families.contains("chat"), "chat is a family: " + families);
        assertTrue(families.stream().noneMatch(f -> f.contains(":")), "families, not scopes: " + families);
        assertEquals(List.copyOf(new TreeSet<>(families)), families, "sorted, each once");
    }
}

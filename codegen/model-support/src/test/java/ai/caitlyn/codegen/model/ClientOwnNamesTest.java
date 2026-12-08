package ai.caitlyn.codegen.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.shapes.ServiceShape;

/**
 * The top of the tree never takes a name the client keeps for its own member in some SDK (ScopeTree.CLIENT_OWN): every
 * SDK spells a node the same way, so a clash in one would rename it there alone, or not compile (Rust's
 * {@code Client::workspace()} beside a {@code workspace} area), or, in Python, silently replace the client's member.
 */
class ClientOwnNamesTest {

    static ScopeTree tree(String collection, String singular, String rootOperation) {
        String model = """
                $version: "2"
                namespace ai.caitlyn.traits

                @trait(selector: "resource")
                structure scope { collection: String, singular: String }

                @trait(selector: "operation")
                structure clientMethod { name: String, namespace: String }

                service Caitlyn { resources: [Thing, Workspace], operations: [%s] }

                @scope(collection: "%s", singular: "%s")
                resource Thing { identifiers: { thingId: String }, read: GetThing }

                @scope(collection: "workspace")
                resource Workspace { read: GetWorkspace }

                @readonly @http(method: "GET", uri: "/things/{thingId}")
                operation GetThing { input := { @required @httpLabel thingId: String } }

                @readonly @http(method: "GET", uri: "/workspace")
                operation GetWorkspace {}

                @clientMethod(name: "me")
                @readonly @http(method: "GET", uri: "/me")
                operation GetCaller {}

                @clientMethod(name: "endpoint")
                @readonly @http(method: "GET", uri: "/endpoint")
                operation Endpoint {}
                """.formatted(rootOperation, collection, singular);
        Model m = Model.assembler().addUnparsedModel("test.smithy", model).assemble().unwrap();
        return ScopeTree.of(m, m.expectShape(software.amazon.smithy.model.shapes.ShapeId.from("ai.caitlyn.traits#Caitlyn"), ServiceShape.class));
    }

    @Test
    void theWorkspaceAreaIsNotOneOfThem() {
        ScopeTree t = tree("things", "thing", "GetCaller");
        assertEquals(ScopeTree.Kind.SCOPE, t.root.children.get("workspace").kind);
    }

    @Test
    void theTransportIsReservedAndClientsAreFree() {
        CodegenException transport = assertThrows(CodegenException.class, () -> tree("transport", "thing", "GetCaller"));
        assertTrue(transport.getMessage().contains("caitlyn.transport: TypeScript's Smithy transport"), transport.getMessage());
        ScopeTree t = tree("clients", "client", "GetCaller");
        assertEquals(ScopeTree.Kind.COLLECTION, t.root.children.get("clients").kind);
    }

    @Test
    void aPropertyASingularOrACallOfTheirNameIsRefused() {
        CodegenException property = assertThrows(CodegenException.class, () -> tree("auth", "thing", "GetCaller"));
        assertTrue(property.getMessage().contains("caitlyn.auth: the sign-in session (every SDK)"), property.getMessage());
        CodegenException singular = assertThrows(CodegenException.class, () -> tree("things", "endpoint", "GetCaller"));
        assertTrue(singular.getMessage().contains("caitlyn.things (its singular endpoint): "), singular.getMessage());
        CodegenException call = assertThrows(CodegenException.class, () -> tree("things", "thing", "Endpoint"));
        assertTrue(call.getMessage().contains("caitlyn.endpoint (Endpoint): "), call.getMessage());
    }
}

package ai.caitlyn.codegen.model;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.ShapeId;

/**
 * The scope a {@code create} returns never has a call, collection, named scope or namespace named after one of its own
 * accessors (ScopeTree.CREATED_OWN): {@code created}, which every SDK has, and the others some SDKs have beside it.
 * Such a member would hide the accessor in TypeScript and Python, not compile in Go, and be hidden in Rust.
 */
class CreatedOwnNamesTest {

    /** A model whose Thing resource is created, with more instance operations, child resources and shapes. */
    static ScopeTree tree(String operations, String resources, String shapes) {
        String model = """
                $version: "2"
                namespace ai.caitlyn.traits

                @trait(selector: "resource")
                structure scope { collection: String, singular: String }

                @trait(selector: "operation")
                structure clientMethod { name: String, namespace: String }

                service Caitlyn { resources: [Thing] }

                @scope(collection: "things", singular: "thing")
                resource Thing {
                    identifiers: { thingId: String }
                    create: CreateThing
                    read: GetThing
                    operations: [%s]
                    resources: [%s]
                }

                @http(method: "POST", uri: "/things")
                operation CreateThing {
                    input := { name: String }
                    output := { @required id: String, start: String }
                }

                @readonly @http(method: "GET", uri: "/things/{thingId}")
                operation GetThing {
                    input := { @required @httpLabel thingId: String }
                    output := { @required id: String }
                }

                @http(method: "POST", uri: "/things/{thingId}/start")
                operation StartThing { input := { @required @httpLabel thingId: String } }

                %s
                """.formatted(operations, resources, shapes);
        Model m = Model.assembler().addUnparsedModel("test.smithy", model).assemble().unwrap();
        return ScopeTree.of(m, m.expectShape(ShapeId.from("ai.caitlyn.traits#Caitlyn"), ServiceShape.class));
    }

    @Test
    void theCheckReadsCallsNotFields() {
        // The created thing's own `created`, `wait` and `scope` fields are read from `created`, so they take nothing
        // from the scope: they pass. The same names as calls on the scope are refused.
        String fields = """
                @http(method: "POST", uri: "/things/{thingId}/poll")
                operation PollThing {
                    input := { @required @httpLabel thingId: String }
                    output := { @required id: String, created: String, wait: String, scope: String }
                }
                """;
        ScopeTree t = assertDoesNotThrow(() -> tree("StartThing, PollThing", "", fields));
        ScopeTree.Method create = t.root.children.get("things").methods.stream().filter(m -> m.name.equals("create")).findFirst().orElseThrow();
        assertTrue(create.creates.get().collection().scope.methods.stream().anyMatch(m -> m.name.equals("start")),
                "the created thing's `start` field beside the scope's start() call");
        CodegenException e = assertThrows(CodegenException.class, () -> tree("StartThing, PollThing", "",
                fields.replace("@http(method: \"POST\", uri: \"/things/{thingId}/poll\")", "@clientMethod(name: \"created\")\n@http(method: \"POST\", uri: \"/things/{thingId}/poll\")")));
        assertTrue(e.getMessage().contains("caitlyn.things(thingId).created (PollThing), on what CreateThing returns: "), e.getMessage());
    }

    @Test
    void aCallNamedCreatedIsRefused() {
        CodegenException e = assertThrows(CodegenException.class, () -> tree("StartThing, CreatedThing", "", """
                @http(method: "POST", uri: "/things/{thingId}/created")
                operation CreatedThing { input := { @required @httpLabel thingId: String } }
                """));
        assertTrue(e.getMessage().startsWith("a created scope takes a name it keeps for itself"), e.getMessage());
        assertTrue(e.getMessage().contains("caitlyn.things(thingId).created (CreatedThing), on what CreateThing returns: what the create returned (every SDK)"),
                e.getMessage());
    }

    @Test
    void aClientMethodAliasOrACollectionOfAnAccessorsNameIsRefused() {
        CodegenException alias = assertThrows(CodegenException.class, () -> tree("StartThing, PollThing", "", """
                @clientMethod(name: "wait")
                @http(method: "POST", uri: "/things/{thingId}/poll")
                operation PollThing { input := { @required @httpLabel thingId: String } }
                """));
        assertTrue(alias.getMessage().contains("caitlyn.things(thingId).wait (PollThing), on what CreateThing returns: "), alias.getMessage());
        CodegenException collection = assertThrows(CodegenException.class, () -> tree("StartThing", "Part", """
                @scope(collection: "parts", singular: "scope")
                resource Part {
                    identifiers: { thingId: String, partId: String }
                    read: GetPart
                }

                @readonly @http(method: "GET", uri: "/things/{thingId}/parts/{partId}")
                operation GetPart { input := { @required @httpLabel thingId: String, @required @httpLabel partId: String } }
                """));
        assertTrue(collection.getMessage().contains("caitlyn.things(thingId).parts (its singular scope), on what CreateThing returns: Rust's Created::scope()"),
                collection.getMessage());
    }

    @Test
    void theRepositorysModelPassesAndIsChecked() throws Exception {
        Model model = Model.assembler().discoverModels().addImport(Path.of("../../model/model.json")).assemble().unwrap();
        ServiceShape service = model.getServiceShapes().iterator().next();
        ScopeTree t = assertDoesNotThrow(() -> ScopeTree.of(model, service));
        // Its created ingestion batch keeps start() beside the batch's `start` mode, which is read from `created`.
        assertEquals(true, t.root.walk().stream().anyMatch(n -> n.methods.stream().anyMatch(m -> m.creates.isPresent()
                && m.creates.get().collection().scope.methods.stream().anyMatch(s -> s.name.equals("start")))));
        // The same model with the batch's start() renamed to `created` is refused: the check covers this model's
        // created scopes, not only the small one above.
        Model renamed = Model.assembler().discoverModels().addImport(Path.of("../../model/model.json"))
                .addUnparsedModel("rename.smithy", """
                        $version: "2"
                        namespace ai.caitlyn.v3
                        use ai.caitlyn.traits#clientMethod
                        apply StartIngestionBatch @clientMethod(name: "created")
                        """)
                .assemble().unwrap();
        CodegenException e = assertThrows(CodegenException.class, () -> ScopeTree.of(renamed, renamed.getServiceShapes().iterator().next()));
        assertTrue(e.getMessage().contains(".created (StartIngestionBatch), on what CreateIngestionBatch returns: what the create returned (every SDK)"),
                e.getMessage());
    }
}

package ai.caitlyn.codegen.rust;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import ai.caitlyn.codegen.model.PreparedModel;
import java.util.List;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.build.MockManifest;
import software.amazon.smithy.build.PluginContext;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.node.Node;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.Shape;
import software.amazon.smithy.model.shapes.ShapeId;
import software.amazon.smithy.model.transform.ModelTransformer;

/**
 * The client's own members and the tree's names never meet in src/scope.rs. A model area named {@code workspace}
 * ({@code GET /v3/workspace}, which every SDK reaches as {@code client.workspace}) once met Rust's
 * {@code Client::workspace()}, the hostname, and the crate did not compile (E0592).
 */
class ClientNamesTest {

    static final ShapeId SERVICE = ShapeId.from("ai.caitlyn.v3#Caitlyn");

    /** A singleton area at the top of the tree named {@code name}, with one read. */
    static String area(String name) {
        return """
                $version: "2"
                namespace ai.caitlyn.v3

                @ai.caitlyn.traits#scope(collection: "%s")
                resource TestArea { read: GetTestArea }

                @readonly
                @http(method: "GET", uri: "/v3/test-area")
                operation GetTestArea {
                    input := {}
                    output := { name: String }
                }
                """.formatted(name);
    }

    /**
     * The repository's model with the area added at the top of the tree. Any area the model already names
     * {@code workspace} goes first, so the test means the same before and after the model has one.
     */
    static Model withArea(String name) {
        Model base = Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap();
        List<Shape> existing = base.getResourceShapes().stream()
                .filter(r -> r.getId().getName().equals("Workspace"))
                .flatMap(r -> java.util.stream.Stream.concat(java.util.stream.Stream.of((Shape) r),
                        r.getAllOperations().stream().map(id -> base.expectShape(id))))
                .toList();
        Model without = ModelTransformer.create().removeShapes(base, existing);
        // Without the model's own lint rules, which want documentation and examples the test has no use for.
        Model added = Model.assembler().discoverModels().disableValidation().addModel(without).addUnparsedModel("area.smithy", area(name)).assemble().unwrap();
        ServiceShape service = added.expectShape(SERVICE, ServiceShape.class).toBuilder()
                .addResource(ShapeId.from("ai.caitlyn.v3#TestArea")).build();
        return added.toBuilder().addShape(service).build();
    }

    static MockManifest generate(Model model) {
        MockManifest manifest = new MockManifest();
        new CaitlynRustPlugin().execute(PluginContext.builder().model(model).fileManifest(manifest)
                .settings(Node.objectNodeBuilder().withMember("service", SERVICE.toString()).build())
                .build());
        return manifest;
    }

    static int count(String text, String pattern) {
        return (int) Pattern.compile(pattern).matcher(text).results().count();
    }

    @Test
    void anAreaNamedWorkspaceIsClientWorkspaceAndTheHostnameIsWorkspaceHost() {
        String scope = generate(withArea("workspace")).getFileString("src/scope.rs").orElseThrow();
        // As client.workspace in TypeScript and Python, and c.Workspace in Go.
        assertEquals(1, count(scope, "\n    pub fn workspace\\(&self\\)"), "one workspace method on the client");
        assertTrue(scope.contains("    pub fn workspace(&self) -> WorkspaceScope {\n"), scope);
        assertTrue(scope.contains("    pub fn workspace_host(&self) -> &str {\n        self.core.workspace()\n    }\n"), scope);
    }

    @Test
    void anAreaNamedLikeTheClientsOwnMemberIsRefusedBeforeAnythingIsWritten() {
        for (String own : List.of("endpoint", "auth", "serverVersion", "workspaceHost", "builder")) {
            CodegenException e = assertThrows(CodegenException.class, () -> generate(withArea(own)), own);
            assertTrue(e.getMessage().startsWith("the top of the client takes a name the client keeps for itself"), e.getMessage());
            assertTrue(e.getMessage().contains("caitlyn." + own + ": "), e.getMessage());
        }
    }

    @Test
    void twoMethodsOfOneNameOnATypeAreRefused() {
        String source = """
                impl Client {
                    pub fn workspace(&self) -> &str {
                        self.core.workspace()
                    }

                    pub fn workspace(&self) -> WorkspaceScope {
                        WorkspaceScope::from_ids(self.core.clone(), vec![])
                    }
                }

                impl rt::Follow for DocumentScope {
                    fn follow(&self) {}
                }

                impl DocumentScope {
                    pub fn get(&self) {}
                }

                impl DocumentScope {
                    pub(crate) fn follow(&self) {}

                    fn get(&self) {}
                }
                """;
        CodegenException e = assertThrows(CodegenException.class, () -> ScopeWriter.checkMethods(source));
        assertTrue(e.getMessage().startsWith("src/scope.rs would give two methods one name: Client::workspace, DocumentScope::get."), e.getMessage());
    }

    @Test
    void aTraitsMethodBesideAnInherentOneOfTheSameNameIsAllowed() {
        ScopeWriter.checkMethods("impl rt::Follow for DocumentScope {\n    fn follow(&self) {}\n}\n\nimpl DocumentScope {\n    pub(crate) fn follow(&self) {}\n}\n");
    }
}

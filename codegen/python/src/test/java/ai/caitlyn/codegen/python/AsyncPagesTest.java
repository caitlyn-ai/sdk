package ai.caitlyn.codegen.python;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import ai.caitlyn.codegen.model.PreparedModel;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.ShapeId;

/**
 * Each page of a list has an asynchronous twin, Async<Page>, whose name must be free: not a shape's, a result's, or a
 * name the package already exports.
 */
class AsyncPagesTest {

    static final ShapeId SERVICE = ShapeId.from("ai.caitlyn.v3#Caitlyn");
    static Model base;

    @BeforeAll
    static void load() {
        base = Model.assembler().discoverModels().addImport(PreparedModel.PATH).assemble().unwrap();
    }

    /** The repository's model with a paginated ListTestThings operation, and {@code extra} Smithy beside it. */
    static Model withList(String extra) {
        String list = """
                $version: "2"
                namespace ai.caitlyn.v3

                @readonly
                @ai.caitlyn.traits#clientMethod(namespace: "testThings", name: "list")
                @paginated(inputToken: "cursor", outputToken: "nextCursor", items: "items", pageSize: "limit")
                @http(method: "GET", uri: "/v3/test-things")
                operation ListTestThings {
                    input := { @httpQuery("cursor") cursor: String, @httpQuery("limit") limit: Integer }
                    output := { @required items: TestThingList, nextCursor: String }
                }

                list TestThingList { member: String }
                %s
                """.formatted(extra);
        Model added = Model.assembler().discoverModels().disableValidation().addModel(base).addUnparsedModel("list.smithy", list).assemble().unwrap();
        ServiceShape service = added.expectShape(SERVICE, ServiceShape.class).toBuilder()
                .addOperation(ShapeId.from("ai.caitlyn.v3#ListTestThings")).build();
        return added.toBuilder().addShape(service).build();
    }

    @Test
    void aPageHasAnAsynchronousTwin() {
        Model model = withList("");
        ModelFacts facts = new ModelFacts(model, SERVICE);
        ShapeId out = model.expectShape(ShapeId.from("ai.caitlyn.v3#ListTestThings")).asOperationShape().orElseThrow().getOutputShape();
        assertTrue(facts.isPage(out));
        assertEquals("ListTestThingsPage", facts.resultNames.get(out));
        assertEquals("AsyncListTestThingsPage", ModelFacts.asyncPage(facts.resultNames.get(out)));
    }

    @Test
    void aTwinNamedLikeAModelShapeIsRefused() {
        CodegenException e = assertThrows(CodegenException.class,
                () -> new ModelFacts(withList("structure AsyncListTestThingsPage { name: String }"), SERVICE));
        assertTrue(e.getMessage().contains("ListTestThings: its page's asynchronous class AsyncListTestThingsPage has the name of"), e.getMessage());
    }

    @Test
    void thePackagesOwnExportsAreTaken() {
        assertTrue(ModelFacts.CORE_EXPORTS.contains("AsyncPaginator") && ModelFacts.CORE_EXPORTS.contains("AsyncStarted"));
        assertTrue(ModelFacts.CLIENTS.contains("AsyncCaitlyn"));
    }
}

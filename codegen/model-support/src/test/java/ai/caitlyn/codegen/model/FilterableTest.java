package ai.caitlyn.codegen.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import software.amazon.smithy.codegen.core.CodegenException;
import software.amazon.smithy.model.Model;
import software.amazon.smithy.model.shapes.OperationShape;
import software.amazon.smithy.model.shapes.ServiceShape;
import software.amazon.smithy.model.shapes.ShapeId;

/** @filterable read as {fields, custom} and as the old map (PROTOCOL.md 18), and where @httpQueryParams may be. */
class FilterableTest {

    /** An inline model: the trait as an open document, a search taking {@code filterable} and {@code member}, and its rules read. */
    static Model model(String filterable, String member, String rulesHttp) {
        return model(filterable, member, rulesHttp, "");
    }

    /** {@link #model(String, String, String)}, with {@code rulesTraits} applied to the rules read. */
    static Model model(String filterable, String member, String rulesHttp, String rulesTraits) {
        String text = """
                $version: "2"
                namespace test

                service Things { version: "1", operations: [Search, GetFilterRules, ListOthers] }

                %s
                @readonly
                @http(method: "GET", uri: "/things/{thingId}/search")
                operation Search {
                    input := {
                        @required @httpLabel thingId: String
                        @httpQuery("filter[status][eq]") status: String
                        %s
                    }
                    output := { items: Items }
                }

                %s@readonly
                @http(%s)
                operation GetFilterRules {
                    input := { @required @httpLabel %s: String }
                    output := { name: String }
                }

                @readonly
                @http(method: "GET", uri: "/others")
                operation ListOthers { input := {}, output := {} }

                list Items { member: Item }
                structure Item { status: String, metadata: Metadata }
                map Metadata { key: String, value: String }
                map Params { key: String, value: String }
                """.formatted(filterable.replace("@filterable", "@ai.caitlyn.traits#filterable"), member, rulesTraits, rulesHttp,
                        rulesHttp.contains("{otherId}") ? "otherId" : "thingId");
        String traits = "$version: \"2\"\nnamespace ai.caitlyn.traits\n\n@trait(selector: \"operation\")\ndocument filterable\n"
                + "\n@trait\nstring stability\n";
        return Model.assembler().addUnparsedModel("traits.smithy", traits).addUnparsedModel("test.smithy", text).assemble().unwrap();
    }

    static final String RULES_HTTP = "method: \"GET\", uri: \"/things/{thingId}/filter-rules\"";
    static final String CUSTOM = "custom: {path: \"metadata\", member: \"filters\", rules: \"test#GetFilterRules\"}";
    static final String MEMBER = "@httpQueryParams filters: Params";

    static Optional<Filterable> read(Model m) {
        OperationShape op = m.expectShape(ShapeId.from("test#Search"), OperationShape.class);
        return Filterable.of(op);
    }

    static void check(Model m) {
        Bindings.checkSupported(m, m.expectShape(ShapeId.from("test#Things"), ServiceShape.class));
    }

    @Test
    void theOldMapIsTheFixedFields() {
        Filterable f = read(model("@filterable(status: [\"eq\"], name: [\"startsWith\", \"eq\"])", "", RULES_HTTP)).orElseThrow();
        assertEquals(Map.of("status", List.of("eq"), "name", List.of("startsWith", "eq")), f.fields());
        assertEquals(Optional.empty(), f.custom());
    }

    @Test
    void theStructureWithoutCustomFilters() {
        Filterable f = read(model("@filterable(fields: {status: [\"eq\"]})", "", RULES_HTTP)).orElseThrow();
        assertEquals(Map.of("status", List.of("eq")), f.fields());
        assertEquals(Optional.empty(), f.custom());
    }

    @Test
    void theStructureWithCustomFilters() {
        Model m = model("@filterable(fields: {status: [\"eq\"]}, " + CUSTOM + ")", MEMBER, RULES_HTTP);
        Filterable f = read(m).orElseThrow();
        assertEquals(Map.of("status", List.of("eq")), f.fields());
        assertEquals(Optional.of(new Filterable.Custom("metadata", "filters", ShapeId.from("test#GetFilterRules"))), f.custom());
        OperationShape op = m.expectShape(ShapeId.from("test#Search"), OperationShape.class);
        Filterable.Rules rules = Filterable.rules(m, m.expectShape(ShapeId.from("test#Things"), ServiceShape.class), op, f.custom().get());
        assertEquals("/things/{thingId}/filter-rules", rules.uri());
        assertEquals(List.of("thingId"), rules.labels());
        assertEquals("filters", Filterable.queryParamsMember(m, op, f.custom().get()));
    }

    @Test
    void customFiltersAloneHaveNoFixedFields() {
        Filterable f = read(model("@filterable(" + CUSTOM + ")", MEMBER, RULES_HTTP)).orElseThrow();
        assertEquals(Map.of(), f.fields());
        assertTrue(f.custom().isPresent());
    }

    @Test
    void aFixedFieldNamedCustomIsTheOldMap() {
        Filterable f = read(model("@filterable(custom: [\"eq\"])", "", RULES_HTTP)).orElseThrow();
        assertEquals(Map.of("custom", List.of("eq")), f.fields());
        assertEquals(Optional.empty(), f.custom());
    }

    @Test
    void customFiltersNeedPathMemberAndRules() {
        Model m = model("@filterable(custom: {path: \"metadata\", member: \"filters\"})", MEMBER, RULES_HTTP);
        CodegenException e = assertThrows(CodegenException.class, () -> read(m));
        assertTrue(e.getMessage().contains("@filterable's custom has no rules"), e.getMessage());
    }

    @Test
    void aRelativeRulesIdIsRefusedNamingTheOperation() {
        Model m = model("@filterable(custom: {path: \"metadata\", member: \"filters\", rules: \"GetFilterRules\"})", MEMBER, RULES_HTTP);
        CodegenException e = assertThrows(CodegenException.class, () -> read(m));
        assertTrue(e.getMessage().contains("test#Search: @filterable's custom.rules \"GetFilterRules\" is not an absolute shape id"), e.getMessage());
    }

    @Test
    void queryParamsAreAcceptedOnTheCustomMember() {
        check(model("@filterable(" + CUSTOM + ")", MEMBER, RULES_HTTP));
    }

    @Test
    void queryParamsAreRefusedAnywhereElse() {
        CodegenException e = assertThrows(CodegenException.class, () -> check(model("@filterable(status: [\"eq\"])", MEMBER, RULES_HTTP)));
        assertTrue(e.getMessage().contains("test#Search: @httpQueryParams is supported only on the member @filterable's custom.member names"), e.getMessage());
        e = assertThrows(CodegenException.class, () -> check(model("@filterable(custom: {path: \"metadata\", member: \"other\", rules: \"test#GetFilterRules\"})",
                MEMBER, RULES_HTTP)));
        assertTrue(e.getMessage().contains("custom.member other is not an input member bound with @httpQueryParams"), e.getMessage());
    }

    @Test
    void prefixHeadersAreStillRefused() {
        CodegenException e = assertThrows(CodegenException.class, () -> check(model("", "@httpPrefixHeaders(\"x-\") extra: Params", RULES_HTTP)));
        assertTrue(e.getMessage().contains("PREFIX_HEADERS bindings are not supported yet"), e.getMessage());
    }

    @Test
    void theRulesReadMustBeInTheSdksWhenTheOperationIs() {
        String internal = "@ai.caitlyn.traits#stability(\"internal\")\n";
        Model m = model("@filterable(" + CUSTOM + ")", MEMBER, RULES_HTTP, internal);
        CodegenException e = assertThrows(CodegenException.class, () -> check(m));
        assertTrue(e.getMessage().contains("test#Search: its custom filters' rules read test#GetFilterRules is left out of the SDKs"), e.getMessage());
        // Both left out: neither is generated, so there is nothing to check.
        check(model(internal + "@filterable(" + CUSTOM + ")", MEMBER, RULES_HTTP, internal));
    }

    @Test
    void theRulesReadMustBeAnOperationOfTheService() {
        String text = "$version: \"2\"\nnamespace test\n\n@readonly\n@http(method: \"GET\", uri: \"/things/{thingId}/other-rules\")\n"
                + "operation OtherRules { input := { @required @httpLabel thingId: String }, output := {} }\n";
        Model m = Model.assembler().addModel(model("@filterable(custom: {path: \"metadata\", member: \"filters\", rules: \"test#OtherRules\"})",
                MEMBER, RULES_HTTP)).addUnparsedModel("other.smithy", text).assemble().unwrap();
        CodegenException e = assertThrows(CodegenException.class, () -> check(m));
        assertTrue(e.getMessage().contains("test#Search: its custom filters' rules read test#OtherRules is not an operation of test#Things"), e.getMessage());
    }

    @Test
    void theRulesReadIsAGetWithTheCallsOwnLabels() {
        CodegenException e = assertThrows(CodegenException.class, () -> check(model("@filterable(" + CUSTOM + ")", MEMBER,
                "method: \"POST\", uri: \"/things/{thingId}/filter-rules\"")));
        assertTrue(e.getMessage().contains("a rules read is a GET, not POST"), e.getMessage());
        e = assertThrows(CodegenException.class, () -> check(model("@filterable(" + CUSTOM + ")", MEMBER, "method: \"GET\", uri: \"/rules/{otherId}\"")));
        assertTrue(e.getMessage().contains("its label {otherId} is not a label of test#Search"), e.getMessage());
    }
}

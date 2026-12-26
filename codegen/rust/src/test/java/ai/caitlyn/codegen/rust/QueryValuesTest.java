package ai.caitlyn.codegen.rust;

import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import software.amazon.smithy.build.MockManifest;

/**
 * A float or double in a query is sent as the shortest text that reads back as the same value, with no exponent:
 * minimumScore 0.3 goes as minimumScore=0.3, as the TypeScript and Python SDKs send it. (Those two use an exponent for
 * very small or large values; the server reads either form.) Knowledge base search's minimumScore is the first such
 * member; a generator that refused it stopped every model update.
 */
class QueryValuesTest {

    static String generated() {
        MockManifest out = ErrorMembersTest.generate(CustomFiltersTest.withSearch("",
                "@httpQuery(\"minimumScore\") minimumScore: Float\n                        @httpQuery(\"weight\") weight: Double"));
        return out.getFiles().stream().sorted().map(p -> out.getFileString(p).orElse("")).collect(java.util.stream.Collectors.joining("\n"));
    }

    @Test
    void aFloatAndADoubleAreWrittenWithToString() {
        String code = generated();
        assertTrue(code.contains("\"minimumScore\", v.to_string()"), code);
        assertTrue(code.contains("\"weight\", v.to_string()"), code);
    }
}

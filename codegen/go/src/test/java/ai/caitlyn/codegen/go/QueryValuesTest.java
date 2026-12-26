package ai.caitlyn.codegen.go;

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
        return CustomFiltersTest.all(out);
    }

    @Test
    void aFloatIsWrittenAtItsOwnPrecision() {
        String code = generated();
        assertTrue(code.contains("strconv.FormatFloat(float64(*in.MinimumScore), 'f', -1, 32)"), code);
    }

    @Test
    void aDoubleIsWrittenAtItsOwnPrecision() {
        String code = generated();
        assertTrue(code.contains("strconv.FormatFloat(float64(*in.Weight), 'f', -1, 64)"), code);
    }
}

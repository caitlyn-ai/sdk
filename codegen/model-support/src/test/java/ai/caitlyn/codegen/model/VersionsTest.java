package ai.caitlyn.codegen.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import software.amazon.smithy.codegen.core.CodegenException;

/** Release numbers compare as numbers, and an unstamped @since("next") is refused: generators read the prepared model. */
class VersionsTest {

    @Test
    void releaseNumbersCompareAsNumbers() {
        assertTrue(Versions.compare("5.218.0", "5.99.9") > 0);
        assertEquals(0, Versions.compare("5.217", "5.217.0"));
    }

    @Test
    void anUnstampedNextIsRefused() {
        CodegenException e = assertThrows(CodegenException.class, () -> Versions.compare("next", "5.217.1"));
        assertTrue(e.getMessage().contains("prepare-model.mjs"), e.getMessage());
    }
}

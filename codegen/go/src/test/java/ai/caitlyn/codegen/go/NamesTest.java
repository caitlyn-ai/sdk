package ai.caitlyn.codegen.go;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class NamesTest {

    @Test
    void initialismsAreOneCase() {
        assertEquals("ErrorCodeRBACNotGuestSafe", "ErrorCode" + Names.exported("RBAC_NOT_GUEST_SAFE"));
        assertEquals("MCPServerID", Names.exported("mcpServerId"));
        assertEquals("SpeechToTextProviderAssemblyAI", "SpeechToTextProvider" + Names.exported("ASSEMBLY_AI"));
        assertEquals("KnowledgeBaseID", Names.exported("knowledgeBaseId"));
        assertEquals("mcpServerID", Names.unexported("mcpServerId"));
        assertEquals("AWSIAMRole", Names.exported("awsIamRole"));
    }
}

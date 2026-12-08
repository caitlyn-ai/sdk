package ai.caitlyn.codegen.python;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class NamesTest {

    @Test
    void aFieldKeepsItsNameUnlessTheBaseModelHasIt() {
        // pydantic v2's BaseModel has no `fields` attribute (checked on 2.11.0, the floor), so the member keeps its name.
        assertEquals("fields", Names.field("fields"));
        assertEquals("knowledge_base_id", Names.field("knowledgeBaseId"));
        assertEquals("json_", Names.field("json"));
        assertEquals("raw_", Names.field("raw"));
        assertEquals("from_", Names.field("from"));
    }
}

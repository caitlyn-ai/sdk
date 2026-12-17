---
type: feat
scope: go
summary: Go's Send answers an agent's questions directly with WithInputAnswers
---

- **Answer in one option:** `conversation.Send(ctx, "", caitlyn.WithInputAnswers(caitlyn.InputAnswer{…}))` answers
  the questions an agent or a connector asked, each by its `InputID`, and the stream carries on from the answers.
  It replaces setting `InputAnswers` through `WithMessageInput`, which still sets any other member. See
  [SendMessage](/api/send-message/).

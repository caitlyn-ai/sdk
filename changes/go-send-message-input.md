---
type: feat
scope: go
summary: Go's Send sets any SendMessage member it has no option for, such as the answers to an agent's questions
---

- **Any member of the message:** `caitlyn.WithMessageInput(func(in *caitlyn.SendMessageInput) { … })` is given the
  request once `Send` has filled in the message, context and attachments, and can set any other member before it is
  sent. When the API adds a member to SendMessage, Go callers can send it straight away. See
  [SendMessage](/api/send-message/).

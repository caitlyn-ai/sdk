---
type: fix
scope: typescript
summary: the TypeScript SDK no longer drops a stream event that has no ID of its own
---

- **Every event without an ID is delivered:** an event sent with no ID of its own, after one that had an ID, was
  taken for a repeat of that event and dropped, because the stream standard reports it with the previous event's ID.
  On an unattended run's watch, the run's status change and its end could be lost this way, so `wait()` saw the end
  only after a reconnection. Now only an event whose own ID was already seen is dropped, as in the other SDKs, and an
  event without an ID has no `eventId`. See [Dropped connections](/streaming/#dropped-connections).

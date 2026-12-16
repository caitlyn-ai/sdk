---
description: "Build on Caitlyn from your own code with the v3 API, its SDKs and the CLI: ask agents questions, load documents into knowledge bases and change agents safely."
pageType: concept
sinceVersion: 5000115000000
resources: []
integrations: []
operations: []
---

# Caitlyn developer docs

Build on Caitlyn from your own code: ask an agent a question and stream its cited answer, load documents into a
knowledge base, and change an agent safely, through the Caitlyn v3 API and its SDKs.

> **Preview.** What these pages describe is available in Caitlyn workspaces today, and more of Caitlyn is being
> added to the v3 API over time. Expect changes before version 1.0.

## Start here

- [Getting started](/getting-started/): install an SDK, create a client for your workspace and make a first call.
- [Authentication](/authentication/): the six ways a client signs in, and which to use.
- [Sign in from a browser](/guides/sign-in-from-a-browser/): a web app calling Caitlyn as the person using it.
- [How ingestion works](/guides/how-ingestion-works/): what happens as files become documents, and how to follow,
  stop and recover it.
- How the SDKs behave: [errors](/errors/), [retries](/retries/), [streaming](/streaming/),
  [pagination](/pagination/) and [telemetry](/telemetry/).

## Embed, sign-in and tools

- [Embed chat in five minutes](/embed/quick-start/): put Caitlyn's chat on a web page with two lines of HTML.
- [Sign-in options](/sign-in/options/): how people sign in, with single sign-on from Microsoft, Google Workspace or Auth0.
- [Tools and connectors](/tools/deploy-an-mcp-server/): give agents tools of your own with an MCP server, or
  [connect an MCP client](/tools/connect-an-mcp-client/) to Caitlyn.
- [Guides still in the app](/guides-in-the-app/): the integration guides written for the current REST API.

## The API reference

One reference covers every SDK. Each operation's page shows the call in every SDK's language (pick a language
once and every page follows), the request and response members, the permission it checks, its errors,
and complete, runnable examples. The examples are compiled against every SDK on each change, so they match the
SDKs you install.

- Operations: [the caller](/reference/get-caller/), [agents](/reference/get-agent-version/),
  [live history](/reference/list-history-entries/), [conversations](/reference/send-message/),
  [workspace events](/reference/watch-workspace-events/),
  [documents](/reference/list-documents/) and [uploads](/reference/create-upload/).
- [Types](/reference/types/agent-configuration/): the objects the operations take and return.
- [Error codes](/errors/NOT_FOUND/): one page per code, at the address each error's `type` names.

## The SDKs

| Language | Package | Runs on |
| --- | --- | --- |
| TypeScript | `@caitlyn-ai/sdk` on npm | Node 20 and later, Bun, Deno, browsers and edge runtimes |
| Python | `caitlyn` on PyPI | Python 3.12 and later |
| Go | the module `github.com/caitlyn-ai/sdk/go` | Go 1.23 and later |
| Rust | `caitlyn-sdk` on crates.io | Rust with tokio |

The SDKs share one version number and behave the same way: the same sign-in modes, retries, errors and
telemetry. None of them depends on an AWS SDK. The source is at
[github.com/caitlyn-ai/sdk](https://github.com/caitlyn-ai/sdk).

## The product docs

How to use, run and govern Caitlyn itself is in the product docs at [docs.caitlyn.ai](https://docs.caitlyn.ai/), for
the people who use it: asking questions, looking after knowledge bases, setting up agents and policies, connections,
sign-in and access. A page here that covers the same ground as one there links to it, under What's next.

## For AI agents and tools

Every page is also Markdown: add `.md` in place of the trailing slash (`/getting-started.md`). The index of them
all is [`/llms.txt`](/llms.txt).

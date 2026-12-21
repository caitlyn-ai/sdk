# Contributing

Everything runs in the toolchain image (`docker/Dockerfile`) through `scripts/docker.sh`: `make` does that
for you. CI runs the same scripts in the same image, so a local run and CI agree.

## Rules

- **Never edit generated code.** `typescript/packages/sdk`, `python/caitlyn`, the generated `go/*.go` files
  (each starts with `// Code generated … DO NOT EDIT.`), `rust/caitlyn-sdk` and `conformance/cases/examples.json`
  come from the model. Change the generator, the runtime or the model, then `make generate`, and commit both. The `generate`
  CI job fails when the committed code differs from a fresh generation.
- **Never edit `model/` by hand.** It is a copy of a published model; `scripts/model-pull.sh` writes it and its
  lock file together, and `scripts/prepare-model.mjs` refuses a snapshot whose SHA-256 does not match the lock.
- **The model and `PROTOCOL.md` change in the app repository**, in `smithy/` (`smithy/PROTOCOL.md` for the
  protocol), not here. A protocol change is agreed for every SDK before any of them implements it, and lands with
  a conformance case that every SDK passes. The `model:snapshot-only` CI job refuses a merge request that edits
  `model/` without pulling a model ("The model snapshot", below).
- **Every protocol behaviour has a conformance case** in `conformance/cases/protocol.json`, and every harness
  runs it. Adding a case there fails the other languages until they implement it, which is the point.
- **Committed generated code comes only from the locked model**, by `make generate`. The `generate` CI job and the
  snapshot check (`model:snapshot-only`) enforce it. `build/dev-sdk/` is the app's local loop ("The app's local
  loop", below): an SDK built from a model that is not locked, for one app worktree. It is gitignored; never copy
  anything from it into the tracked tree, and never commit it.

## Tests and time

Every timer in a test is deterministic. A test that waits on the wall clock passes on a quiet machine and fails on
a busy CI runner, and one that changes what the code does under test no longer tests what users run. So tests
control time from outside the code, never from inside it:

1. **Wait on events, never on time.** A test waits for the thing itself: a hold the mock server releases (such as
   `holdJobs`), a request it recorded, a channel or a state change. Never a fixed sleep that hopes it has happened.
2. **No upper bounds on real elapsed time** ("dropped within a second"): a busy runner breaks them. Assert order,
   counts and outcomes. Where a deadline is the behaviour under test (a timeout firing), use virtual time.
3. **Virtual time comes from below the code, never from a hook in it.** The SDKs and the CLI have no test-only
   clock or switch; virtual time replaces the platform's own:
   - Go: `testing/synctest`. Inside its bubble, timers, tickers and `time.Sleep` run on a fake clock that moves
     only when every goroutine is blocked. It can't control a real socket, so give the code an `http.Client` with
     an in-memory transport there.
   - TypeScript: Node's `mock.timers`, which replaces the global timers the SDK already calls.
   - Python: an event loop with a virtual clock.
   - Rust: `tokio`'s paused time, only where nothing waits on a real socket.
4. **Shorter waits through public options.** Tests shorten a wait with the same documented option a user has: a
   call or stall timeout, a wait's timeout, a retry delay. If a wait has no such option and a user could reasonably
   want one, add a real, documented option; never a test-only knob.
5. **Lower bounds are fine** ("waited at least the `Retry-After`"): they can't fail spuriously. Keep them short (a
   small `Retry-After` from the mock) or virtual.

`scripts/test-timers.mjs` (the `tests:timers` CI job, `make test-timers`) finds the wall clock in the tests of every
language: sleeps, timers and clock reads. Where one is right, such as a sleep inside a synctest bubble, a comment
on its line or the line above says why: `// timers: virtual (synctest)`. Today's remaining uses are counted per file
in `scripts/test-timers-baseline.json`, a ratchet: no file may gain one, a new file has none, and when a file loses
some, `node scripts/test-timers.mjs --update` lowers its count, which the check asks for.

## The toolchain's caches

`scripts/docker.sh` keeps the toolchain's caches in Docker volumes, so a run doesn't start cold. It creates each one
labelled with what it holds (`ai.caitlyn.sdk.cache`) and whose it is (`ai.caitlyn.sdk.checkout`: a checkout's path,
or `shared`).

| Volume | Holds | Whose | Losing it costs |
| --- | --- | --- | --- |
| `caitlyn-sdk-cargo-target-<hash>` | Cargo's build output (`CARGO_TARGET_DIR`), often 1 to 2 GB | one checkout | a cold Rust build: the next `make rust` or `make conformance` compiles every crate again |
| `caitlyn-sdk-m2-<hash>` | the Maven repository the generators publish to | one checkout | a few seconds of the next `make generate` |
| `caitlyn-sdk-go-build` | Go's build cache | shared | the next Go build, vet and race-detector run compile everything again; it grows with every Go version and module change (tens of GB) |
| `caitlyn-sdk-go-mod` | Go's downloaded modules | shared | a re-download |
| `caitlyn-sdk-cargo` | Cargo's registry and downloaded crates | shared | a re-download |
| `caitlyn-sdk-gradle` | Gradle and its dependencies | shared | a re-download |
| `caitlyn-sdk-npm` | npm's download cache | shared | a re-download |
| `caitlyn-sdk-uv` | uv's download cache | shared | a re-download |
| `caitlyn-sdk-node-modules` | `typescript/node_modules`, built for Linux | shared | the next `npm ci` |

`<hash>` is the first 12 hex characters of the sha256 of the checkout's path. Cargo's output and the Maven
repository are per checkout because two checkouts building at once in one volume corrupt each other's builds. So
every worktree gets its own pair, and they outlive it: nothing removes a volume when its worktree goes.

`make cache-clean` (`scripts/cache-clean.sh`) lists every `caitlyn-sdk-` volume with its size and what would happen
to it, and removes nothing. `make cache-clean ARGS=--yes` removes what it listed for removal:

- a per-checkout volume whose checkout no longer exists. Its label names the path, or, for a volume made before the
  labels, it is the one no existing worktree of this repository hashes to;
- a shared cache only when you name it: `ARGS="--yes --go-build"` empties the Go build cache (also `--gradle`,
  `--go-mod`, `--npm`, `--uv`, `--node-modules`, `--cargo`). It refills on the next run that needs it.

It never removes a volume a container mounts, running or stopped (a `docker.sh` run, or the dev container
`CAITLYN_DOCKER_NAME` starts), a live checkout's volumes, or anything outside the `caitlyn-sdk-` prefix. There is no
age rule: Docker doesn't record when a volume was last used. Run it after removing worktrees, and name
`--go-build` when Docker's disk is short; `docker system df -v` shows what each volume takes. A worktree in another
clone of this repository isn't one of this repository's worktrees: run the clean from the clone whose worktrees made
the volumes, or its unlabelled volumes look orphaned.

## Regenerating

```bash
make generate
```

`scripts/generate.sh` does, in order:

0. `scripts/version.mjs stamp`: writes the version in `VERSION` into the hand-written files that carry it and into
   the generator settings (see "Versions" below).
1. `scripts/prepare-model.mjs`: checks `model/model.json` against the lock file and writes
   `build/model/model.json`, without the app's lint-rule metadata (those rules run in the app's model build)
   and with any `@since("next")` stamped as the lock's `stampNext`. A model has `"next"` until the app releases it:
   one built from a branch of the app, and one built from the app's `main` between a merge and the app's next release
   (the release stamps every `"next"` with its number). The docs decide availability from the latest published
   model, not from these stamps (docs/README.md, "Since, and Not available yet").
2. `scripts/gen-example-cases.mjs`: writes `conformance/cases/examples.json` from the model's `@examples`.
3. `gradle test publish` in `codegen/`: compiles and tests the generators and writes them to
   `codegen/build/repo`, a file repository. Nothing is published anywhere else. The generator tests read
   `build/model/model.beta.json` (`PreparedModel`), the beta channel's model, which step 1 writes on every channel,
   so run `make generate` once before `gradle test` on its own.
4. `smithy build` in `codegen/`: runs the four generators (`codegen/smithy-build.json`).
5. Copies the output into `typescript/packages/sdk`, `python/caitlyn`, `go/` and `rust/caitlyn-sdk`, then tidies
   it (`scripts/postgen-ts.mjs`, `gofmt`, `rustfmt`).
6. `scripts/version.mjs check`: fails if any file that names the SDK version, generated or hand-written, names
   another one.

The generators share their model-reading rules through `codegen/model-support`: how operations become client
methods (PROTOCOL.md section 10), how outputs are named, which SSE union member is the failure event, which
error members the runtimes already carry. Change a naming rule there and every SDK changes together.

## The app's local loop

`scripts/dev-sdk.sh` builds the TypeScript SDK from a model the Caitlyn app has just built, so the app can run against
a model change before it is published. The app drives it (`pnpm sdk:local`, and its watcher); you don't run it by hand
here, and `make generate` does not use it.

```bash
scripts/docker.sh scripts/dev-sdk.sh build/dev-sdk/<name>/model/source.json <name>
CAITLYN_DOCKER_NAME=caitlyn-sdk-dev scripts/docker.sh   # a long-lived container, for `docker exec … scripts/dev-sdk.sh`
```

- **Its input** is the app's `smithy` build output, which the app copies to `build/dev-sdk/<name>/model/source.json`;
  `<name>` is the app worktree's name.
- **Everything it writes** is under the gitignored `build/dev-sdk/<name>/`: the model the generators read
  (`scripts/prepare-model.mjs --dev`, which skips the lock check and keeps the lock's `stampNext`), the Smithy output,
  and a TypeScript workspace whose `packages/sdk` and `packages/sdk-core` are built as published. It never writes a
  tracked file, `model/`, the lock or `conformance/`.
- **It is quick on purpose:** the generators are recompiled only when one changed (`gradle publish -x test`, its
  daemon kept warm in the long-lived container), and only the TypeScript projection is built. A model change takes
  about 5 s in a warm container.
- **Its last line on stdout** is a JSON summary with the SDK's commit, the model's SHA-256 and the packages' paths. A
  failed build exits non-zero and leaves the previous build in place.

## Running conformance

```bash
make conformance        # every SDK, then scripts/check-conformance.mjs
make typescript         # or one language: type checks, lint and its harness
make python
make go
make rust
```

The TypeScript SDK runs on its own runtime (`typescript/packages/sdk-core`: `src/protocol.ts`, `src/retry.ts` and
`src/runtime/`), not on the whole Smithy runtime, and has a second build for browser pages without the server-only
sign-in modes. Its harness runs against both: in Node by `make typescript` (`npm run conformance` and
`npm run conformance:browser-build`), and in headless Chromium, Firefox and WebKit by the `typescript:browser` CI job
(`cd typescript && npx playwright install && npm run conformance:browser` locally). A model that uses a Smithy feature
the runtime does not implement fails the package build (`typescript/scripts/check-runtime-schemas.mjs`).

Each harness starts the mock server (`conformance/mock-server/server.mjs`, Node, no dependencies), resets it
before each test and drives it through `/__mock/`:

| Endpoint | Use |
| --- | --- |
| `POST /__mock/reset` | Clear state, faults, the request log and any primed example |
| `POST /__mock/faults` | Inject faults: status codes per operation with `Retry-After`, dropped or cut streams, `message.failed`, unknown events, enum values and fields, `X-Amzn-Errortype`, a different `Caitlyn-Api-Version` |
| `GET /__mock/requests` | The request log, to assert on what the SDK sent |
| `GET /__mock/answered?path=…&status=…` | Answers once a request whose path contains `path` has been answered with `status`, so a case waits on that event rather than polling the log |
| `POST /__mock/example` | Answer the next request with an example case, after checking the request matches it |
| `GET /__mock/example` | Whether the primed case was served, and how the request differed |

There are two kinds of case:

- **Protocol cases** (`conformance/cases/protocol.json`): retries, pagination, streams, tolerance of unknown
  data, typed errors, cancellation, updates, wire headers, the hostile AWS environment, `@since`, telemetry,
  the endpoint and sign-in. Each harness has one test per case, named after its id.
- **Example cases** (`conformance/cases/examples.json`, generated): one per `@examples` entry in the model.
  The design guide (section 12) also asks for a 403 and a 404 case for every operation, so the generator
  synthesises the missing ones from the model: a 403 `PERMISSION_DENIED` for every operation (it is a service
  error, so no example carries it), and a 404 `NOT_FOUND` for every operation whose `@permission` names an
  entity and whose examples have no 404. The case holds the input, the exact request an SDK must send for it (worked out from the HTTP bindings)
  and the response. The harness calls the operation with the input; the mock server checks the request; the
  harness checks the output or the typed error. A new operation gets cases the moment the model has examples
  for it, and every harness calls it through the scope tree (`conformance/cases/scope-tree.json`) with no change of
  its own: TypeScript and Python find the method from the model, Go by reflection on the generated client
  (`conformance/go/examples_test.go`), and Rust through calls `scripts/docs-snippets.mjs rust-conformance` writes
  from the scope tree before the harness is compiled (`conformance/rust/tests/generated/`, not committed). Only a
  call the scope tree does not describe is written by hand: one that takes a file (Go's `exampleOverrides`, Rust's
  `HAND_WRITTEN_CALLS`), a message with its options and Go's per-document watch. So `model:main` passes for a model
  that only adds operations.

`scripts/check-conformance.mjs` reads each harness's report (`build/conformance/`) and fails if any case is
missing or failed in any language.

## Running the examples against a workspace

The conformance suites run against a mock server. The developer docs' examples also run against a real Caitlyn
workspace, so an example in the docs is known to work, not only to compile. `scripts/examples-live.mjs` runs
each SDK's examples in the toolchain image against the workspace's API and prints a table of checks: one per
operation, and one that `stream.reset` reaches the caller.

```sh
CAITLYN_WORKSPACE=your-workspace.example.com CAITLYN_AGENT_ID=… CAITLYN_TOKEN_REF='op://…' \
  make examples-live            # or: node scripts/examples-live.mjs typescript python
```

- `CAITLYN_WORKSPACE` is the workspace's hostname. The examples call `https://<workspace>/api`, or
  `CAITLYN_ENDPOINT` when it is set.
- The credential is a personal access token for a person in that workspace: `CAITLYN_TOKEN`, or
  `CAITLYN_TOKEN_REF`, a 1Password secret reference the script reads with `op read`. It is passed into the
  container by name, never on a command line, and the script never prints it.
- `CAITLYN_AGENT_ID` is an agent whose draft can answer.
- `CAITLYN_KNOWLEDGE_BASE_ID` is a knowledge base the checks may add documents to, and `CAITLYN_PUBLISH_AGENT_ID`
  an agent the checks may publish. Without one, the checks that need it print
  `skip <check>: no knowledge base configured` or `skip <check>: publishing turned off`; a language runner may
  skip for no other reason. Reading a history entry uses the publish agent's history, so without one it
  skips with `publishing turned off`; listing an empty history is a pass.
- A check refused with 403 `PERMISSION_DENIED` reports `fail <check>: 403 PERMISSION_DENIED: <detail>`. The script
  turns that into `skip <check>: public role only` only when `CAITLYN_PUBLIC_ROLE_ONLY=1`, set while the workspace's
  role setup has not run: a 403 does not say which role the caller has. Otherwise it is a failure. The setting is
  empty in the CI job, so a run has to set it deliberately, and a run that sets it says so at the top of its summary.
- The table lists every skip with its reason. A skip is not a pass: a skipped check blocks a release unless it is
  accepted for that release.
- The checks put the workspace back as they found it. The draft checks change the draft and restore it; saving
  creates a uniquely named version and deleting removes it. Publishing, on the publish agent only, saves that agent's
  draft as a uniquely named version, publishes it (with live's ETag as If-Match), checks `publishedAt`, then
  deletes the saved version; live keeps what was published. Each run adds a history entry to that agent, as
  publishing does.
- The document checks delete every document they create. DeleteDocument deletes the document CreateDocument made
  and DeleteDocument.wait waits for it to be gone; DeleteDocument.processing deletes a document while it is
  still being processed and expects the delete to be accepted and the document to stay gone; BatchDeleteDocuments deletes a second document together with an
  identifier that does not exist, and expects `accepted` for the document and `failed` with `NOT_FOUND` for the
  other, in request order. A check that fails part way still batch-deletes what the run created and waits until
  each is gone.
- Each language's runner is `scripts/examples-live/<language>.sh`. It runs the examples with the client's
  `endpoint` set to `CAITLYN_ENDPOINT`, and prints `ok <check>` or `fail <check>: <why>` for each check.

It needs a workspace and a credential, so it is not part of `make check`. In CI it is the manual
`examples:live` job: it runs in merge request pipelines and in pipelines started through the API or the web, against
the workspace and agent in `CAITLYN_WORKSPACE` and `CAITLYN_AGENT_ID` (both can be set for a pipeline), with the
token from the masked project variable `CAITLYN_TOKEN_MR2062`. The table is in the job log.

## The model snapshot

`model/model.json`, `model/openapi.json` and `model/PROTOCOL.md` are a copy of the app's model, whose source is
`smithy/` in the app repository (https://git.customd.com/custom-d/caitlyn/platform/caitlyn): `smithy/PROTOCOL.md`,
and the Smithy sources under `smithy/model/` that `model.json` and `openapi.json` are built from.
`scripts/model-pull.sh` writes them together with `model/model.lock.json`, so a pulled snapshot always changes the
lock file.

A pull also keeps `model/changes/<version>.json`: the `changes.json` the app publishes beside each release's model,
listing what changed in the public API since the release before. It keeps one for every published version after the
previous lock's, up to and including the one it pulls, so a release the SDKs skipped still has its entry; the files
accumulate across pulls, and the developer site's Changelog lists each as an API release. A version published before
the app wrote `changes.json` is skipped with a note, and `--from-build` keeps the build's `build/changes.json` only
when it has one.

An edit made to `model/` here would be erased by the next pull. So the `model:snapshot-only` job, on every merge
request pipeline, fails when a file under `model/` changes and `model/model.lock.json` does not, and its message
says where to make the change. `make model-snapshot-check` runs the same check locally against `origin/main`, and
`make check` includes it.

To change the protocol or the model: change `smithy/` in the app repository. When that change merges to the app's
`main`, the `model:main` job here brings it in (below); nobody pulls a model into `main` by hand.

`scripts/model-pull.sh --prerelease <app checkout>/smithy` takes an app build, and stamps `@since("next")` as the app
version that build's server reports in `Caitlyn-Api-Version` (its `package.json` version, without a suffix). So the
SDK's version check (PROTOCOL.md section 9) passes on that app build's own server and refuses, sending nothing, on an
older one. The lock records `"prerelease": {"appVersion", "appCommit"}`. `--from-build` copies the same files but
keeps the previous lock's `stampNext` unless `STAMP_NEXT` is set. A published model never contains `"next"`.

The `model:version-check` job (`scripts/model-check.sh`, deciding in `scripts/model-check.mjs`) says whether the SDKs
may be released from the snapshot. It compares what the models say, not their version numbers: the app releases
several times a day, mostly without touching the model, and none of those releases needs anyone to pull a model. It
fails when the snapshot is:

- **behind:** a published model that says something different from the latest published one;
- **hand-pulled:** an unpublished build with no `prerelease` record, one `model:main` didn't make;
- **a stale pre-release:** a `model:main` pre-release, where the app has released since its build (the latest release
  is later than its `stampNext`) and that release's model says something the pre-release doesn't.

It passes for the latest published model (or one identical to it), for a `model:main` pre-release that the latest
release shipped (the same model, each `@since("next")` stamped with that release's number), and for a `model:main`
pre-release built since the latest release (its `stampNext` is that release or later). In a merge request it's a
warning; on `main` and `v*` tags it fails, and `docs:publish` needs it.

## How a model change reaches the SDK

The model belongs to the app repository; the generator, the runtimes and the docs belong to this one.

```
app repository: a merge to main that changes smithy/
  │  triggers this project with APP_COMMIT
  ▼
this repository: model:main (scripts/model-main.sh)
  build the app's model at APP_COMMIT → model-pull.sh --prerelease → make generate → docs/cli/tree.json
  → did a package change? (scripts/package-inputs.mjs, against main)
      no, and nothing in model/ but the lock: stop, nothing to commit
  → the TypeScript, Python, Go and Rust suites and the CLI's tests at once, and the conformance check
  → only if every one passes: commit to main, and tag v<next>-beta.<n> if a package changed
      (no package changed, or only the model's documentation did: the commit is docs(model), with no tag)
  ▼
the beta tag: PyPI and crates.io from the GitHub mirror, and go/v<next>-beta.<n> for Go
```

- **No merge request.** The commit goes straight to `main` because it is generated from a model the app has
  already merged, and it is pushed only once every suite has passed on it. `model:main` runs one at a time, and
  never alongside the `release` job (both are in the `main-push` resource group), and starts from the newest `main`.
- **A beta only when a package changed** ("What makes a release", below). It generates at `main`'s version and
  compares each package's inputs with `main`:
  - A package differs: the beta.
  - A package differs, but the model changed only in its documentation (`smithy.api#documentation` and
    `smithy.api#examples`): the packages differ only in their doc comments and help text (the SDKs' comments and
    docstrings, the CLI's `--help`, `caitlyn describe`, its usage-error example hints and `--skeleton` comments). The
    snapshot and the regenerated code are committed untagged as `docs(model): …, which changes only documentation`,
    with a `Release: none` trailer: the docs read the new descriptions, no beta is cut, and no stable release counts
    the commit. The comments ship with the next release something else makes. `scripts/model-diff.mjs`
    `documentationOnly` decides it. It compares the two models with those traits taken off, each side's
    `@since("next")` stamped with its lock's `stampNext` and the lint metadata (`validators`, `suppressions`) left out,
    as the generators see them. It ignores the order of the model's own keys, `shapes`, each shape's and member's
    keys, each `traits` map and `metadata`'s keys, and nothing else: member order, the order inside every trait's
    value (the CLI copies `@filterable` and `@sortable` in it; the SDKs build their named scopes in `@scopeAliases`'
    order) and array order all count. It keeps what a generator reads out of documentation for behaviour
    (`DOCUMENTATION_READS`: today, the upload purpose an `@uploadTarget` member names, "`purpose: {agentAvatar:
    true}`", which the upload helpers send), read on the model as Smithy assembles it, so a description applied to a
    member, or inherited from a mixin, counts. Changing such a phrase is a beta. So is a documentation-only change
    while `main` holds a stable release (its `VERSION` is no pre-release) and the model has an experimental
    operation: `main` then has the stable channel's code, without that operation, and this job generates the beta
    channel's, so the packages differ by more than doc comments ("Channels: beta and stable", below).
  - No package differs, but the model does (a trait only the docs read, a new `model/changes/` file): the snapshot is
    committed untagged as `docs(model): …`, so the docs read it, and nothing is released.
  - Neither: only the lock's record of where the model came from would change, so the job commits nothing and
    passes; the lock already describes that model. The first `model:main` run tagged `v0.12.0-beta.1` for a model
    byte for byte main's (SHA-256 86a466e5), because the lock had changed.
- **The suites run at once** (`scripts/model-main-suites.sh`), each to its end with its own log, printed in turn
  and kept as the job's artifacts (`build/model-main/`); the job fails, naming them, if any fails. They are the four
  language suites and the CLI's tests (`scripts/test-cli.sh`), since a model can break the CLI as well as an SDK.
  Each conformance harness's mock server has its own range of ports, the CLI's take ports the kernel picks, and
  `scripts/prepare-model.mjs` writes `build/model/model.json` atomically, so no suite reads another's half-written
  model (`scripts/model-main-suites.test.mjs`).
- **When model:main fails on the CLI's tests.** Usually a model adds a command group, or a wait or a shared watch,
  with no help of its own (`TestGroupsSayWhatTheyCover`: "says nothing of what the group covers; give it a short in
  naming.yaml"). Fix it in the SDK, not the model: a merge request adds the entry (`groups:` or `commands:` in
  `cli/naming.yaml`), then, once it has merged, retry the failed model:main job. Never pull the model into `main` by
  hand to get past it, and there is no switch that skips the CLI's tests.
  That works because of one rule: a `naming.yaml` entry keyed on something from the model (a group or generated
  command, an example's flag on one, an identifier, a column, an error code, an operation, a scope family) that names
  something the model doesn't have, yet or any more, is **stale**, not wrong. The CLI ignores it, and the tests only
  log it, so the merge request passes on today's model, and a model that drops what an entry names passes too. What
  the model has and `naming.yaml` lacks still fails. A stale entry fails `scripts/test-cli.sh --stale`, which the
  `cli:stale-entries` job runs on every pipeline, allowed to fail: an orange job means an entry to take out (or one
  still waiting for its model). A key that uses an alias (`kb documents`), or of several words whose first is no
  command (`organization cost-settings`), is wrong whatever the model, and fails.
  A stale `impact` entry is one to act on at once, not when convenient: while it is stale, the operation it was for
  (renamed, say) has only its default impact class, from its method and name, so agents and CI may need less to run
  it. The app's [#3536](https://git.customd.com/custom-d/caitlyn/platform/caitlyn/-/work_items/3536) makes impact,
  and the identifier `--confirm` names, traits on the operations, so they travel with a rename. A `confirm` entry
  that names an identifier the command no longer has fails closed, on the command's first identifier. And a stale
  `scopes` family is still offered at sign-in, since the CLI doesn't carry the model's permission catalogue.
- **Main or nothing.** It pushes the commit and its beta tag together (`git push --atomic`), and only while `main` is
  still the commit it started from (`scripts/model-main-publish.sh`). If a merge request merges while the suites run,
  the job fails saying so and pushes nothing, neither the commit nor the tag: retry it, and it starts again from the
  newest `main`. The commit carries every file the suites tested; the job fails before committing if a tracked file
  changed that it would leave out.
- **The version.** `<next>` is the minor version after the last stable tag; `<n>` counts that version's betas. The
  commit stamps the beta's version into every file that carries one, so `main` always names the newest beta.
- **A change to the SDK's own code** (the generator, a runtime, conformance cases, docs) goes through a merge
  request as usual.
- **The app does not use a published SDK.** It pins a commit of this repository in its `sdk.ref` and builds the
  TypeScript SDK from its own model (the app's internal v3 SDK article). An app merge request that needs an SDK
  change sets `sdk.ref` to the commit at the head of that SDK merge request's branch; once the SDK merge request
  merges, the app sets `sdk.ref` to a commit on `main` before it merges too.

Setting it up, once:

- the app's `main` pipeline needs a job that triggers this project when `smithy/` changes:

  ```yaml
  trigger:sdk:
    stage: release
    trigger:
      project: custom-d/caitlyn/sdk
      branch: main
    variables:
      APP_COMMIT: $CI_COMMIT_SHA
    rules:
      - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
        changes: [smithy/**/*]
  ```

- the app project must allow this project's job token to read its repository (app project, Settings, CI/CD, Job
  token permissions);
- `GITLAB_TOKEN` (under "Releasing") pushes the commit and the tag, so the bot must be allowed to push to `main`.

To run it by hand for an app commit: Build → Pipelines → Run pipeline on `main` with `APP_COMMIT` set, or start the
same pipeline through the API:

```sh
glab api -X POST projects/857/pipeline -H 'Content-Type: application/json' \
  --input - <<< '{"ref": "main", "variables": [{"key": "APP_COMMIT", "value": "<app commit>"}]}'
```

## How an SDK change reaches the app

The app builds its TypeScript SDK from its own model, with this repository's generators and runtime at the commit its
`sdk.ref` pins ("The app's local loop", above). The pin stays a pin: the app's `pnpm-lock.yaml` records the SDK
packages' dependencies, and an SDK change can break the app's code, so the app moves to each new SDK `main` in a
merge request of its own, whose pipeline proves it. The `app:sdk-ref` job (`scripts/app-sdk-ref.mjs`) opens it:

```
this repository: a merge to main, once typescript and conformance pass
  ▼
app:sdk-ref (scripts/app-sdk-ref.mjs)
  → is this still main's newest commit?                        no: stop, the newer pipeline does it
  → is an open merge request from sdk-ref/main a person's?      yes: stop, and leave it alone
  → did anything change what the app builds since its pin?      no: stop (docs, examples, cli/, typescript/test/,
                                                                 go/, python/, rust/, model/ but for the lock's
                                                                 stampNext and version, conformance/ and the
                                                                 release notes don't)
  → the app's branch sdk-ref/main: the bot's open one with app main merged in (never rebased or forced), or a new one
    from app main; sdk.ref written, one commit, pushed. The lockfile is never touched
  → the one open merge request from it, opened or updated: the SDK merge requests it brings in, breaking first
  → does it change nothing but sdk.ref, with the SDK packages' dependency fields unchanged?
        yes: auto-merge, bound to the commit pushed, and Status::Merge Review: it joins the app's merge train when its
             pipeline passes and a person approves it; a push in between stops that
        no (changed dependencies, a change a person pushed there, a Draft, a head that moved before auto-merge was set,
             which the merge train answers with 409, or a run that pushed nothing onto a person's change): no
             auto-merge, and any it set is cancelled; Status::In Progress
  (the status label says what the job's last run found. A run that stops for a person, or fails, once the job knows its
  merge request is open sets Status::In Progress: sdk.ref missing or not a plain file, a merge conflict, sdk.ref naming
  no SDK commit, a head that never shows, a branch that moved before the job could close it, or any error, a merge-train
  refusal other than 409 among them. A run that fails before it has looked up the merge request leaves the label as it
  was, which is still right, since nothing on the branch changed. A run with nothing to update leaves the status as it
  was, unless the branch carries a person's change (anything besides sdk.ref since it left app main, or a last commit
  whose author or committer isn't the bot, as after a rebase from the web), which makes it Status::In Progress. The
  label can read Merge Review after a person spoofs the bot's identity or re-runs a clean bump's pipeline; the guard
  still stops the merge)
```

- **The job runs no app code: only git and the GitLab API.** It runs on this repository's `main` with every
  protected variable here (release, registry and Homebrew tokens, and `APP_SDK_REF_TOKEN`), and any app Developer can
  push `sdk-ref/main`, so it runs no npm, no pnpm and no pnpmfile, from the branch or from app main. On the branch it
  merges app main in and writes one file, `sdk.ref`. That must be a plain file there: when it is a symlink, the job
  writes nothing and comments, since following it would write wherever the job can reach. The same goes for a
  directory or a submodule there, and for `sdk.ref` deleted on the branch.
- **It never writes the lockfile.** As a guide, it compares the fields that decide it (`dependencies`,
  `optionalDependencies`, `peerDependencies`, `peerDependenciesMeta`, `engines`, `os`, `cpu` and `bin`) in the SDK's two
  committed `package.json` files, at the commit app main pins and at the new one; only `sdk`'s own dependency on
  `sdk-core` is skipped. This is a heuristic: the app installs packages it generates from its own model, not these
  files. The app's pipeline (its frozen install and build) is the backstop. Unchanged: the bump may merge itself.
  Changed: the job moves `sdk.ref` only and sets no auto-merge, and the description lists what changed. It asks a person
  to run `pnpm install` with that `sdk.ref`: if the lockfile changes, they open a merge request of their own from app
  main that sets `sdk.ref` and commits the lockfile, and close the bump once theirs has merged (the next SDK merge that
  changes what the app builds opens a fresh one); if it doesn't change, they merge the bump by hand.
- **A breaking SDK change** turns the merge request's pipeline red, and its description names the SDK merge requests it
  brings in. Fix the app in a merge request of your own from app main that sets `sdk.ref` to the same commit, not on
  `sdk-ref/main`. The app's `sdk-ref:guard` job runs first in every pipeline on that branch, and fails unless the
  pipeline is the bot's own (or a merge train a person with merge rights started) and the merge request changes nothing
  but `sdk.ref`, pinning a full SHA on this repository's `main`. Close the bump once yours has merged: the next SDK
  merge that changes what the app builds opens a fresh one.
- **A merge conflict** with app main in anything but `sdk.ref` (the lockfile included: on the branch it is a person's)
  is left to a person: the job logs it, comments once per branch head, changes nothing and passes. The change a person
  pushed belongs in a merge request of their own: move it there, then either revert it on `sdk-ref/main` while the bump
  is open (that push's pipeline fails too, and the next SDK merge that changes what the app builds updates the branch,
  and that pipeline is the bot's), or close the bump and delete the branch, and the next SDK merge that changes what the
  app builds opens a fresh bump from app main. The job fails on a branch left with no merge request whose last commit is
  a person's.
- **A merge request a person opened** from `sdk-ref/main` is never adopted: the job logs it, naming it, and stops
  without failing, changing nothing. Bumps are paused until it is closed or merged. Its pipelines aren't the bot's, so
  the app's guard fails them, and it can't merge.
- **A leftover `sdk-ref/main`** with no open merge request is deleted and started again from app main when its last
  commit is the bot's. When it is a person's, the job fails, naming it, and leaves it.
- **Once app main has the move** (someone pinned it by hand), the job closes its merge request and deletes the branch,
  unless the branch carries something app main lacks, or has moved since the job read it.
- **A manual pin still works**: an app branch that sets its own `sdk.ref` is never touched.
- **Running it again is safe**: a branch already at the commit, with nothing to add, pushes nothing.

What it needs, on this project (Settings → CI/CD → Variables):

- `APP_SDK_REF_TOKEN`: a token for a service account that is a Developer on the app and a Reporter here, with the `api`
  and `write_repository` scopes. Not a project access token: the app's pipelines for the merge request run as the user
  who pushed, with that user's access, and they read this project's repository and toolchain image, which a project
  access token's bot can't be given. Masked and hidden, protected, with "Expand variable reference" off. The job doesn't
  run without it. In the app, the service account is in `main`'s "Allowed to merge" list. Then set its user id as the
  app's project CI/CD variable `SDK_REF_BOT_USER_ID` (not protected, since `sdk-ref/main` isn't; masking isn't needed).
  A project variable overrides the `''` the app's `.gitlab-ci.yml` sets, so a push to the branch can't change it. Until
  it is set, the app's `sdk-ref:guard` fails every pipeline on the branch.
- `APP_SDK_REF_ASSIGNEE_IDS` (optional): the app user ids the merge request is assigned to, comma-separated, when the
  job opens it and each time it updates it. An update adds them beside whoever is assigned already.

**To let green moves merge with no person at all**, two changes do it: add the service account to the app's
"Approval needed for merging to main" approval rule, and set `APP_SDK_REF_APPROVE` to `true` here. The job then
approves a merge request that changes nothing but `sdk.ref`, on the commit it pushed, when it sets auto-merge. The
app resets approvals on every push, and the guard fails a pipeline for anyone's push but the bot's, so nothing a
person pushes to the branch can merge that way.

## Channels: beta and stable

An operation's `@stability` is `ga`, `preview` (`beta`, its older name, until the app's rename lands), `experimental`
or `internal`. `experimental` operations ship only in the betas:

- **beta**: every public operation, experimental ones included. `model:main` builds it (`SDK_CHANNEL=beta`), and
  every `v<next>-beta.<n>` tag publishes it.
- **stable**: the same, without the experimental operations and the shapes nothing else uses (their inputs, outputs
  and structures of their own). A stable release publishes it.

`scripts/prepare-model.mjs` writes `build/model/model.json` for the channel (`scripts/model-channel.mjs`), so all
four SDKs, the CLI's command manifest, the conformance cases and the suites see the same operations (the generator
tests read the beta channel's copy, `build/model/model.beta.json`, on both, so a test that names an experimental
operation doesn't fail a stable release). The channel is
`SDK_CHANNEL`'s, else `VERSION`'s: a pre-release version is beta, a release stable. So the committed code always
matches its version: `main` holds the beta while it names a beta, and the release commit holds the stable channel.
The docs build always reads the beta channel's model, and says which operations are experimental.

- **A stable release** (`stamp-version`, `scripts/stamp-stable.sh`): when the model has an experimental operation,
  it stamps the release version, regenerates the stable channel, and runs the four suites and the conformance check
  on it. The release commit carries that code, and `scripts/release-stage.mjs` deletes the generated files the
  stable channel no longer has (the job's artifacts can't carry a deletion, so it lists them in
  `build/stable-removed.txt`). With no experimental operation the stable channel's code is the beta's byte for byte,
  so it only stamps.
- **An experimental-only change is a beta, not a stable release.** `model:main` tags the beta as usual, and when the
  stable channel's model is unchanged, or changed only in its documentation (`scripts/model-channel.mjs`
  `stable-change`, which uses `documentationOnly`), its commit carries `Stable-Release: none`;
  `scripts/release-analyzer.mjs` doesn't count such a commit, and the release notes leave it out. The stable release
  changes once the operation is promoted to `preview` or `ga`: that beta changes the stable model too.
- **Tests**: `scripts/model-channel.test.mjs` (the filter, the byte-identical case, the trailer, the release commit's
  deletions) and `scripts/channel-check.sh` (the CI job `generate:channels`: the generators on both channels, with
  the fixture operation in `scripts/model-channel-fixture.mjs`).

## What makes a release

A release, stable or beta, happens **if and only if** something a package is built from changed: the SDKs' sources,
generated or hand-written, in any language, the files a package ships with them (its manifest, README, licence), the
tools that shape a build's output (the npm build and its lock file), or the CLI's binary and what is published with
it. A change to the docs, the tests or test data, the tooling, CI or the model alone releases nothing.

One exception: a change to the model's documentation alone (its descriptions and examples) releases nothing either,
though the generated doc comments and help text it changes are package inputs. `model:main` commits it as
`docs(model)` with a `Release: none` trailer and no tag, and the docs publish it from `main`; the comments reach
users with the next release something else makes. The trailer is `model:main`'s alone: it counts only on that job's
`docs(model): the model of app commit …, which changes only documentation` subject
(`scripts/package-inputs.mjs` `noRelease`), so never write it by hand. On any other commit it is ignored.

`scripts/package-inputs.mjs` says what each package is built from (`node scripts/package-inputs.mjs list`), from the
packages' own manifests where they say it, and the `release:package-inputs` job checks it against what the
packaging tools report each package ships (`cargo package --list`, `uv build`, `go list`). The rule holds in three
places:

- **The stable release** (`release`, semantic-release): `scripts/release-analyzer.mjs` counts only the commits since
  the last release that changed a package input, and their types set the bump (feat minor, fix, perf and revert
  patch, a breaking change minor before 1.0). No such commit, no release; the release notes leave out the others.
  A `model:main` commit with a `Stable-Release: none` trailer, or its documentation-only `docs(model)` commit with
  `Release: none`, never counts (`scripts/package-inputs.mjs` `noRelease`).
- **Betas** (`model:main`): a beta only when a regenerated package differs from `main`, and not when the model
  changed only in its documentation ("How a model change reaches the SDK"). **Betas by hand** (`release:beta`): a
  beta only when the release notes since the last beta or stable release have an entry and a package input changed
  ("Betas", below).
- **Merge request titles** (`changes:check`): a releasing title (feat, fix, perf, revert, or `!`) must change a
  package input, and a change to one needs a releasing title, with its change file (`changes/README.md`). Titles,
  commit subjects and change file summaries are plain sentences in ordinary word order, as
  [changes/README.md](changes/README.md) says under **summary**.

The versions are one line: every package has the version in `VERSION`, so a change to any one package releases them
all. The packages ship no tests: the crates, the sdists and wheels and the npm tarballs carry none (the
`release:package-inputs` job fails if one does). The Go module is the exception: a module zip always carries its
directory's `_test.go` files, and Go has no way to leave them out, so `go/core/version_test.go` ships, though no
user's build compiles it and a change to it releases nothing.

## Releasing

**Never tag by hand, and never edit `VERSION`.** A stable release is a person's decision: start the manual
`release` job on a `main` pipeline, and it cuts the release in the order the app repository's pipeline does:

1. `fetch-semantic-version` (a semantic-release dry run) writes the next version to `VERSION.txt`.
2. `stamp-version` stamps it into every SDK file (`scripts/version.mjs release`), as artifacts.
3. `release` (semantic-release) checks the stamped files name that version, writes the release notes ("Release
   notes", below) and adds them to the top of `CHANGELOG.md` (`@semantic-release/changelog`), commits both to `main` as `chore(release): x.y.z`
   (`@semantic-release/git`), tags that commit `v<version>`, tags the same commit `go/v<version>` for the Go
   module (`scripts/go-tag.mjs`), and creates the GitLab release with the same notes.
4. The push mirror takes `main` and the protected tags to `github.com/caitlyn-ai/sdk`. The Go release is done:
   `go get github.com/caitlyn-ai/sdk/go@v<version>` resolves the `go/` tag from GitHub.
5. On GitHub, three workflows publish from the tag, and each first checks the tag's files carry its version
   (`scripts/version.mjs check`):
   - `release-npm` tests, builds and checks the packages, then stages `sdk-core` and then `sdk`;
   - `release-pypi` builds `caitlyn-core` and `caitlyn` (sdist and wheel) and publishes them to PyPI, core first;
   - `release-crates` packages and verifies both crates (`cargo publish --dry-run`), then publishes
     `caitlyn-sdk-core` and then `caitlyn-sdk` to crates.io.

   `release-github` creates the GitHub release (below).
6. On npmjs.com, account settings → Staged Packages: check both versions (name, version, dist-tag `latest`,
   publisher), then approve them, `sdk-core` with or before `sdk`, since the SDK depends on that exact
   `sdk-core` version. A batch approves both with one two-factor challenge.
7. The CLI releases from the same tag, here, with no click: once `release:version` passes, `cli:release` builds
   and signs it, `cli:publish` uploads it to build.caitlyn.ai and moves its channel, then `cli:packages` pushes the
   Homebrew formula and the Scoop manifest. A beta tag moves only the beta channel and skips Homebrew and Scoop.
   Until the first stable CLI release, a beta also replaces the installers and the minisign key on build.caitlyn.ai.
   `cli:image`, the container image, is still started by hand: it needs a `docker-privileged` runner, and none is
   registered yet.

**GitHub releases.** On the same tag, `.github/workflows/release-github.yml` creates the GitHub release for it on the
mirror, titled with the tag, with the version's section of the tag's `CHANGELOG.md` as its notes
(`scripts/changelog-section.mjs`). Only the highest version
tag is marked the latest release. A beta tag (see "Betas") has no section in `CHANGELOG.md`, which only a stable
release writes: its release is a pre-release, never the latest, and its notes are its own changes, since the beta or
release before it, from `scripts/release-notes.mjs beta` on the beta's tree: the same notes as its GitLab release and
the Changelog's In beta entry. Running it again edits the release rather than failing. It uses the workflow's
own `GITHUB_TOKEN` with `contents: write`; there is nothing to set up.

To create or correct a GitHub release by hand, run the workflow from `main` with the tag: in GitHub, Actions →
`release-github` → Run workflow, or `gh workflow run release-github.yml --repo caitlyn-ai/sdk --ref main -f tag=v0.8.0`.
A tag from before `CHANGELOG.md` existed (v0.8.0 and earlier) takes its notes from `main`'s `CHANGELOG.md`, which
was seeded with the GitLab releases' notes for v0.3.0 to v0.8.0; v0.2.0 and earlier have no GitHub release.

**Links in the notes point at the GitHub mirror**, never at this GitLab, which the public cannot open: the notes are
`CHANGELOG.md` and the GitHub releases, and the GitLab release shows the same text. The mirror has the same commits
and tags, so `https://github.com/caitlyn-ai/sdk/commit/<sha>` and `…/compare/vX...vY` work. `scripts/release-notes.mjs`
writes them with the GitHub address, not semantic-release's `repositoryUrl`, which must stay this GitLab because it
pushes there (issue references are left out, since their numbers are this GitLab's). As a safety net, `release-github` points any link still under
`https://git.customd.com/custom-d/caitlyn/sdk/` at the mirror, and fails rather than publish any other
`git.customd.com` address.

The release commit has no `[skip ci]`, on purpose: GitHub Actions skips every `push`-triggered workflow whose head
commit message contains `[skip ci]`, `[ci skip]`, `[no ci]`, `[skip actions]` or `[actions skip]`, and a tag push is
a push, so `release-npm` would never run ("Skipping workflow runs",
https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-workflow-runs/skipping-workflow-runs).
GitLab skips the release commit's `main` pipeline with a workflow rule instead.

The `release` job pushes the release commit and the tag with `GITLAB_TOKEN`, a CI variable (masked, protected)
holding a project access token (`GITLAB_TOKEN`, bot user `project_857_bot_f4d639af535f0bcf131cd87b09f601c5`) with
the **Maintainer** role and the `api` and `write_repository` scopes. Two protections must let that bot through:

- the protected `v*` and `go/v*` tags allow Maintainers to create them;
- the protected branch `main` must allow the bot to push (Settings → Repository → Protected branches → `main` →
  "Allowed to push and merge"). Merges stay as they are.

The token expires: replace it before then, or releases stop with "HTTP Basic: Access denied" (the template's
README, https://git.customd.com/custom-d/devops-platform/ci-templates/semantic-versioning).

### Betas

`model:main` tags a beta, `v<next>-beta.<n>`, with each model change it commits ("How a model change reaches the
SDK"). A fix or a feature merged here, with no model change, reaches a beta by hand: the `release:beta` job on a
`main` pipeline (`scripts/release-beta.sh`).

- **When:** start it from the newest `main` pipeline once its suites and `conformance` have passed. It cuts a beta of
  that pipeline's commit, and refuses (pushing nothing) when `main` has moved since.
- **What it checks:** whether anything that makes a release has merged since the tag before it. That is the newest
  beta of `<next>`, or the last stable release when there is none. It asks the release notes
  (`release-notes.mjs since-beta`, the Changelog's Unreleased entry) and the package inputs (`package-inputs.mjs`).
  With no entry, or only `entry: none` change files, or no package change, it says so, passes and tags nothing.
- **The number:** both jobs count from the same tags (`scripts/next-beta.sh`): the minor version after the last
  stable release, and one more than that version's betas so far, whichever job made them.
- **What it pushes:** as `model:main` does (`scripts/model-main-publish.sh`). A commit on `main` stamps the beta's
  version into every file that carries one, so `main` names the newest beta and the tag passes `release:version`.
  It is tagged and pushed with `main` atomically, then comes the Go tag. The commit is `build(beta): v<version>, …`,
  which makes no release of its own. It is never semantic-release's `chore(release): …`, and it writes no
  `CHANGELOG.md`, which is a stable release's.
- **Order:** it shares the `main-push` resource group with `model:main` and `release`, so none of them moves `main`
  under another.

A beta tag publishes, whichever job made it, with no one involved apart from the npm approval:

- **Python**: `caitlyn-core` and `caitlyn` to PyPI as `<next>b<n>` (PEP 440's spelling), which `pip` installs only
  when asked for a pre-release;
- **Rust**: the crates to crates.io as `<next>-beta.<n>`, which Cargo picks only when asked for exactly;
- **Go**: the tag `go/v<next>-beta.<n>`, which `go get …@latest` passes over;
- **GitHub**: a release marked as a pre-release, never the latest;
- **GitLab**: a release, `v<next>-beta.<n>`, dated by its tag (the tag pipeline's `release:gitlab-beta` job,
  `scripts/gitlab-release.mjs`); running the job again updates it;
- **npm**: `release-npm` stages both packages as `<next>-beta.<n>` under the `beta` dist-tag, so `latest` stays the
  last stable release. As for a release, a maintainer approves them on npmjs.com with two-factor authentication
  ("npm", below), the one step that is not automatic.

The GitHub and GitLab releases' notes are that beta's own changes, since the beta or stable release before it, as
the Changelog's In beta entry has them (`node scripts/release-notes.mjs beta <next>-beta.<n>`). A stable release's
GitLab release is semantic-release's (the `release` job).

To run `release-npm` again by hand for a tag whose run failed, start it from the tag, not from `main`: the `npm`
environment allows only `v*` tags, so a run from `main` is refused before it starts.

```
gh workflow run release-npm.yml --repo caitlyn-ai/sdk --ref v<next>-beta.<n> -f tag=v<next>-beta.<n>
```

A stable release is the manual `release` job on a `main` pipeline (above).

### npm

`@caitlyn-ai/sdk-core` and `@caitlyn-ai/sdk` are released from a GitHub mirror of this repository by
`.github/workflows/release-npm.yml`, with npm provenance. npm trusted publishing accepts OpenID Connect tokens
from GitHub Actions (and GitLab.com), not from this GitLab, so the mirror is what lets a release carry
provenance and need no stored npm token. GitLab stays the source: the mirror only receives `main` and tags.

The workflow never publishes directly. It **stages** each version (`npm stage publish`), and a maintainer
approves it on npmjs.com with two-factor authentication, which is the release's one approval
(https://docs.npmjs.com/staged-publishing). Version 0.0.1 of both packages was published by hand by a maintainer;
every version after it goes through the workflow.

What is set up (by the maintainers who own the `caitlyn-ai` GitHub organisation and npm scope):

1. **The mirror repository: `github.com/caitlyn-ai/sdk`**. Actions enabled; nobody pushes
   to it except the mirror.
2. **The push mirror, over HTTPS** (GitLab's "Set up a push mirror from GitLab to GitHub",
   https://docs.gitlab.com/user/project/repository/mirror/push/#set-up-a-push-mirror-from-gitlab-to-github):
   - In GitHub, create a fine-grained personal access token with resource owner `caitlyn-ai`, repository
     access "Only select repositories" → `caitlyn-ai/sdk`, and permissions **Contents: read and write** and
     **Workflows: read and write**. GitHub refuses a push that adds or changes a file under `.github/workflows/`
     from a token without the Workflows permission, and this repository carries the release workflows.
   - In GitLab, `custom-d/caitlyn/sdk` → Settings → Repository → Mirroring repositories → Add new: Git repository
     URL `https://github.com/caitlyn-ai/sdk.git`, direction Push, authentication method "Username and Password",
     username the GitHub account that owns the token, password the token.
   - Turn on "Mirror only protected branches", so `main` reaches GitHub and work-in-progress branches do not.
     Protect the release tags `v*` and the Go tags `go/v*` too (Settings → Repository → Protected tags, allowed to
     create: Maintainers) so they are mirrored.
   - **The token expires.** Fine-grained tokens have an expiry date. Note it, and replace the token in the
     mirror's settings before then: once it expires the mirror stops (GitLab shows the error on the mirror),
     and a release tag pushed after that never reaches GitHub.
3. **The `npm` environment.** In the GitHub repository, Settings → Environments → `npm`, with deployment
   limited to `v*` tags and **no required reviewer**. The environment stays because the trusted publishers are
   bound to its name; a reviewer there would only add a second approval before the one on npmjs.com.
4. **Trusted publishers on npm.** For each of `@caitlyn-ai/sdk-core` and `@caitlyn-ai/sdk`: Settings →
   Trusted publishing → GitHub Actions, organisation `caitlyn-ai`, repository `sdk`, workflow
   `release-npm.yml`, environment `npm`, allowing **`npm stage publish` only**: direct `npm publish` is off, as
   npm recommends. Set publishing access to "Require two-factor authentication and disallow tokens", so the
   workflow can only stage, and only a maintainer with two-factor authentication can make a version public.
   Staged publishing needs npm 11.15.0 or later; the workflow pins its npm version.

The steps of a release are under "Releasing" above.

### PyPI

`caitlyn-core` and `caitlyn` are published to PyPI from the GitHub mirror by `.github/workflows/release-pypi.yml`,
with PyPI trusted publishing and attestations, for the same reason as npm: PyPI accepts OpenID Connect tokens from
GitHub Actions, not from this GitLab, and no PyPI token is stored anywhere. Unlike npm there is no staging step: the
workflow uploads, and the version is public. `caitlyn` pins `caitlyn-core` to the same version, so the workflow
uploads `caitlyn-core` first (job `publish-core`, environment `pypi-core`), then `caitlyn` (job `publish-sdk`,
environment `pypi`). Each package has its own environment because PyPI takes only one pending publisher for each
repository, workflow and environment. It skips files PyPI already has, so running it again after a part-failed upload finishes
the release.

It runs on every release tag and every beta tag (a beta as `<next>b<n>`: see "Betas"), and by hand: in GitHub,
Actions → `release-pypi` → Run workflow, from `main`, with the
tag (such as `v0.9.0`). Running it by hand publishes a release whose run failed. Either way it builds the tag's tree.

**The first PyPI release was 0.8.1.** Releases up to v0.8.0 are not on PyPI: their `pyproject.toml` files have no
readme, licence or project URLs, and PyPI never lets a published version's metadata change.

To set it up, once (a maintainer of the `caitlyn-ai` GitHub organisation, with a PyPI account that has two-factor
authentication):

1. **Pending publishers on PyPI.** On pypi.org, Your account → Publishing → "Add a new pending publisher" → GitHub,
   once for each package, with owner `caitlyn-ai`, repository name `sdk` and workflow name `release-pypi.yml`:
   - PyPI project name `caitlyn`, environment name `pypi`;
   - PyPI project name `caitlyn-core`, environment name `pypi-core`.

   A pending publisher does not reserve the name: the first upload through it creates the project and makes that
   account its owner, and the pending publisher becomes the project's trusted publisher
   (https://docs.pypi.org/trusted-publishers/creating-a-project-through-oidc/).
2. **The `pypi` and `pypi-core` environments.** In the GitHub repository, Settings → Environments → New environment,
   once for each, with deployment branches and tags limited to `v*` tags and the `main` branch (`main`, because a run
   by hand starts from `main`: without it, publishing an existing tag by hand is refused), and no required reviewer.
3. **The first release.** Nothing to do: the next release tag runs the workflow, which publishes both projects.
4. **Co-maintainers.** Once both projects exist, add the other maintainers on each: the project → Manage →
   Collaborators, role Owner, so more than one person can manage each project.

### crates.io

`caitlyn-sdk-core` and `caitlyn-sdk` are published to crates.io from the GitHub mirror by
`.github/workflows/release-crates.yml`, with crates.io trusted publishing: the workflow exchanges the job's OpenID
Connect token for a publish token that lasts 30 minutes and is revoked when the job ends
(https://crates.io/docs/trusted-publishing). No crates.io token is stored anywhere. `caitlyn-sdk` depends on
`caitlyn-sdk-core` at the same version, so `caitlyn-sdk-core` goes first. A version crates.io already has is skipped.

The workflow has two jobs:

- `package` runs on every release tag and every beta tag (see "Betas"). It checks the versions, then packages both crates and builds each from its
  package (`cargo publish --dry-run --workspace`, which builds `caitlyn-sdk` against the packaged
  `caitlyn-sdk-core`), so a crate that would not build from crates.io fails before anything is published.
- `publish` runs only when the repository variable `CRATES_IO_TRUSTED_PUBLISHING` is `true`. crates.io lets a
  trusted publisher be added only to a crate that already exists, so the first version of each crate is published by
  hand, and the workflow stops after the dry run until then.

Run by hand (Actions → `release-crates` → Run workflow, from `main`, with the tag) to publish a release whose run
failed or that was tagged before the variable was set.

**The first crates.io release was 0.8.1**, published by hand as below; releases up to v0.8.0 are not on crates.io,
since `caitlyn-sdk` there has no README for its crates.io page.

To set it up, once (a maintainer of the `caitlyn-ai` GitHub organisation, with a crates.io account signed in through
GitHub and a verified email address):

1. **A short-lived token.** On crates.io, Account Settings → API Tokens → New Token: name it for this, the shortest
   expiry offered, scopes `publish-new` and `publish-update`, crates `caitlyn-sdk*`.
2. **The first publish, by hand, core first,** from a clean checkout of the first release tag (the tag's files
   carry its version; its `release-crates` run has already passed the dry run):

   ```bash
   git fetch --tags && git checkout v0.8.1   # the first release on crates.io
   cd rust
   read -rs CARGO_REGISTRY_TOKEN && export CARGO_REGISTRY_TOKEN   # paste the token; it is not echoed or stored
   cargo publish --locked -p caitlyn-sdk-core
   cargo publish --locked -p caitlyn-sdk
   unset CARGO_REGISTRY_TOKEN
   ```

3. **Trusted publishers.** On crates.io, for each of `caitlyn-sdk-core` and `caitlyn-sdk`: the crate → Settings →
   Trusted Publishing → Add: GitHub, repository owner `caitlyn-ai`, repository name `sdk`, workflow filename
   `release-crates.yml`, environment `crates`.
4. **Revoke the token** (Account Settings → API Tokens → Revoke).
5. **The `crates` environment.** In the GitHub repository, Settings → Environments → New environment → `crates`,
   with deployment branches and tags limited to the `main` branch and `v*` tags, and no required reviewer.
6. **Turn publishing on.** In the GitHub repository, Settings → Secrets and variables → Actions → Variables → New
   repository variable: `CRATES_IO_TRUSTED_PUBLISHING`, value `true`.
7. **Co-owners.** Add the other maintainers as owners of each crate, on crates.io under the crate's Settings →
   Owners (or `cargo owner --add <github-login> <crate>`, with a token that has the `change-owners` scope).

### Go

The Go SDK is the module `github.com/caitlyn-ai/sdk/go`: the `go/` directory of the GitHub mirror, with its runtime
at `github.com/caitlyn-ai/sdk/go/core`. Nothing is uploaded anywhere. Go finds a version of a module in a
subdirectory by a tag with the directory as its prefix (https://go.dev/ref/mod#vcs-version), so every release has
two tags on the release commit: `v<version>` for everything else, and `go/v<version>` for Go. The Go module proxy
(proxy.golang.org) fetches a version from GitHub the first time someone asks for it, and pkg.go.dev lists it after
that.

`semantic-release` creates the Go tag right after it pushes `v<version>` (`.releaserc.yml`, `publishCmd`, which runs
`scripts/go-tag.mjs` with the release job's `GITLAB_TOKEN`). The script tags the commit `v<version>` points at, leaves
a Go tag that is already there alone, and fails if one is on another commit. It also refuses a release whose
`go/go.mod` declares another module path, since Go would reject that version.

The import path changed from `github.com/caitlyn-ai/caitlyn-go` to `github.com/caitlyn-ai/sdk/go` before anything
was published under the old one. Every release up to v0.8.0 still declares the old path in its `go/go.mod`, so they
have no Go release: **the first Go release was v0.8.1** (`go/v0.8.1`).

To tag a release by hand, when its Go tag failed: in GitLab, Build → Pipelines → Run pipeline, on `main`, with the
variable `GO_TAG` set to the release tag (such as `v0.9.0`), then start the manual `release:go` job.

Set up once, before the first Go release:

1. **Protect the Go tags.** In GitLab, `custom-d/caitlyn/sdk` → Settings → Repository → Protected tags → `go/v*`,
   allowed to create: Maintainers. The push mirror sends only protected tags, and `v*` does not match `go/v0.9.0`.
2. **After that release**, check it resolves: `go list -m github.com/caitlyn-ai/sdk/go@v<version>`.

## Release notes

Every release's notes are written by `scripts/release-notes.mjs`, which semantic-release runs as its notes generator
(`.releaserc.yml`, `generateNotesCmd`). Nobody writes or edits notes at release time. A release's section has:

- **One entry per change file** added since the last release (`changes/<name>.md`, the format is in
  [changes/README.md](changes/README.md)): its summary, linked to the commit that added it, and its highlights, each
  saying what changed and why, and linking the page it is about.
- **A line for each releasing commit with no change file**, from its subject, as semantic-release wrote them before.
  The `model:main` job's `feat(model)` commits get none when the API changed: the next item says what they did.
- **What changed in the public API**, from the model at the last release tag to the one being released
  (`scripts/model-diff.mjs`, which says what the app's `CaitlynChanges` says, checked against two changes.json it
  wrote): new operations, changed operations and types (members, errors, error codes, enum values), stability changes,
  and the breaking ones together under **Breaking API changes**. Each operation and type links to its reference page,
  worked out from the model as the docs build does (`scripts/docs-reference.mjs` `referencePages`). This works whether
  the snapshot is locked to a published model or a local build.
- **BREAKING CHANGES**, every change file with `breaking: true`.

**A stable release's own files.** Betas stack: each beta's change files say what changed since the beta before, so a
stable release after several betas would list a name one beta gave and a later one changed again, or a model update by
its version. `changes/releases/<version>/` makes that release's section read as what changed since the last stable
release, without editing the change files, so every beta's notes stay as they were:

- `overview.md`: one paragraph the section opens with, the few changes that matter most to someone upgrading, linking
  their pages. The Changelog shows it above the release's entries, and the feed gives it as the release's summary.
- any other `<name>.md`: an entry in the change-file format with `replaces: a, b`, the change files (named without
  `.md`) it stands in for. Those files make no entry in that release's notes, and the entry links the commit of the
  first it names, and the `covers` of every file it names. A file can be named by several entries, which is how one
  is split; an entry with `entry: none` drops the files it names. A breaking file needs a breaking entry in its place,
  so no break leaves BREAKING CHANGES, unless it broke nothing since the last stable release (a name only a beta had):
  then an entry says so with `unbreaks: <name>`. Entries are listed with the remaining change files in file-name
  order, so a name places one.

Only `notes <version>` reads them: the betas' notes, the Unreleased entry and the change files are unchanged.
`changes:check` checks them: each reads well and names only change files added since the last stable release; only
the next stable release, the version the betas since the last one are of, has files; a version's directory holds only
`overview.md` and `<name>.md` entries at its top, and anything else git would commit there is refused, not skipped;
and a released version's files, its notes' history, are never added to, edited or deleted. Write them before the
stable release, and print the section with `node scripts/release-notes.mjs notes <version>`.

**Merge requests.** A title is a plain sentence in ordinary word order, as [changes/README.md](changes/README.md)
says under **summary**. A releasing title (`feat`, `fix`, `perf`, `revert`, or `!`; not a `docs` or `ci` scope)
needs a change file. The `changes:check` job fails when it is missing, reads badly (no bold lead, no docs link, internal
wording), has another type than the title, or disagrees with it about `!`, and when the model's changes break callers
(a removed operation, member or enum value, a member made required, a changed type) without the title's `!` and a
breaking change file. A changed type breaks no one when both are plain strings or numbers (the SDKs spell them as the
language's own types, so no one imports their names) and the new one takes every value the old one did: a wider
number, or a length or range no narrower (`scripts/model-diff.mjs` `widens`). An enum, structure, list, map or union
changed to another breaks code that names it. Like `docs:mr-title`, rerun it after editing the title: GitLab starts no
pipeline for that.

**A change that merged without its file.** Any merge request can add one later with `commit: <hash>` in its front
matter, naming the commit it describes: it takes that commit's line in the notes, and is checked against that commit's
title rather than its own. The commit must be on `main`, not released yet, and have no other file.

**The preview.** A merge request's docs preview (`docs:build` with `DOCS_UNRELEASED=on`) opens its Changelog with an
**Unreleased** entry: the section the next release would have if it were cut once the merge request merged. That is the
change files and releasing commits merged to `main` since the last release, the merge request's own change files (or
its title, as the squash commit it becomes, when it adds none), and the model's changes. The merge request's own entries,
and the API changes its model brings, are marked **This merge request**. Its links are checked with every other page's,
so a broken one fails the preview, not the release. The live site never shows the entry, and the feed leaves it out.
`node scripts/release-notes.mjs unreleased` prints it locally, from `origin/main`.

**Trying it on past releases.** `node scripts/release-notes.mjs dry-run <version> <from tag> <to tag> <dir>` prints the
section a past release would have had with `<dir>`'s change files, each standing for that range's releasing commit of
its type. `docs/site/test/fixtures/release-notes/` holds change files for 0.10.0, 0.10.1 and 0.11.0, written from their
merge requests, and `docs/site/test/release-notes.test.mjs` regenerates the three.

## Commit messages

Conventional commits, in British English: `feat(codegen): …`, `fix(conformance): …`, `ci: …`,
`docs: …`. The type decides the release ("How a version is chosen"), so pick it for what the commit does to the
SDKs: a merge request's squash commit or merge commit message is what semantic-release reads. Never write a skip-CI marker
(the bracketed "skip ci" or "ci skip") anywhere in a commit message, even to talk about it: GitLab then skips that
commit's pipelines, and GitHub Actions skips its push-triggered workflows. A regenerate from a new model is `feat(model): regenerate the SDKs from model <version>`.

---
description: "Run the Caitlyn CLI in a CI job: how it knows it is in CI, why it never prompts there, and how it signs in from environment variables or without secrets."
pageType: cli
sinceVersion: 0
resources: []
integrations:
  - workload-identity
operations: []
productLinks:
  - https://docs.caitlyn.ai/connections/api-credentials/ Give a system access with an API integration
---

# The CLI in CI

The CLI knows when it runs in a CI job. It never asks a question there, `caitlyn auth login` refuses to run, and it
signs in from environment variables alone: no profile, no keychain and no browser.

## How the CLI knows it's in CI

It reads the variables each CI system sets: `GITLAB_CI`, `GITHUB_ACTIONS`, `BUILDKITE`, `CIRCLECI`, `TF_BUILD`
(Azure Pipelines), `BITBUCKET_COMMIT`, `CODEBUILD_BUILD_ARN`, and `JENKINS_URL` with `BUILD_ID`. Any other system
that sets `CI` counts too.

`CAITLYN_CI` overrides what it finds: a system's name (`gitlab`, `github`, `buildkite` and so on), `generic`, or
`off`. `CI=false` also turns detection off.

## Signing in

Give the job one credential, and the workspace:

| Variable | What it is |
| --- | --- |
| `CAITLYN_WORKSPACE` | The workspace, such as `your-company.caitlyn.ai` |
| `CAITLYN_TOKEN` | A personal access token ([A personal access token](/authentication/#a-personal-access-token)) |
| `CAITLYN_CLIENT_ID` and `CAITLYN_CLIENT_SECRET` | An API client's ID and secret ([A service: client credentials](/authentication/#a-service-client-credentials)) |
| `CAITLYN_ID_TOKEN` | The job's own identity token ([Signing in without secrets](#signing-in-without-secrets)) |

Keep the token and the client secret in your CI system's masked, protected variables. The CLI reads a secret only
from the environment, never from a file.

Set exactly one credential. With two, such as `CAITLYN_TOKEN` and `CAITLYN_CLIENT_ID`, every command stops with
`TWO_CREDENTIALS`: the CLI never chooses between credentials for you. `CAITLYN_AUTH` names the mode outright when
you want to be explicit: `token`, `client-credentials` or `workload-identity`.

The examples on this page assume the job already has the CLI: see [Installing the CLI](/cli/install/).

```yaml
# .gitlab-ci.yml
sync-docs:
  variables:
    CAITLYN_WORKSPACE: your-company.caitlyn.ai
    # CAITLYN_CLIENT_ID and CAITLYN_CLIENT_SECRET are masked, protected CI/CD variables
  script:
    - caitlyn kb sync KB4T7YQ2WL ./docs --folder /docs/ --yes
```

## Signing in without secrets

> **Not available yet.** The CLI has this mode, but Caitlyn workspaces do not accept workload sign-in yet. Until
> they do, sign in with a token or client credentials.

With workload identity, the job proves who it is with the OpenID Connect token its CI system issues, and exchanges
it for a Caitlyn token at each sign-in. Nothing secret is stored. Set `CAITLYN_AUTH=workload-identity`, and the CLI
finds the token itself:

- **GitLab:** an `id_tokens` entry named `CAITLYN_ID_TOKEN`, with the audience `https://<workspace>/api`.
- **GitHub Actions:** the job's `permissions: id-token: write`. The CLI asks GitHub for a token with the right
  audience.
- **Buildkite:** the CLI runs `buildkite-agent oidc request-token` for one.

```yaml
# .gitlab-ci.yml
sync-docs:
  id_tokens:
    CAITLYN_ID_TOKEN:
      aud: https://your-company.caitlyn.ai/api
  variables:
    CAITLYN_AUTH: workload-identity
    CAITLYN_WORKSPACE: your-company.caitlyn.ai
  script:
    - caitlyn kb sync KB4T7YQ2WL ./docs --folder /docs/ --yes
```

```yaml
# .github/workflows/sync-docs.yml
jobs:
  sync-docs:
    runs-on: ubuntu-latest
    permissions:
      id-token: write
      contents: read
    env:
      CAITLYN_AUTH: workload-identity
      CAITLYN_WORKSPACE: your-company.caitlyn.ai
    steps:
      - uses: actions/checkout@v4
      - run: caitlyn kb sync KB4T7YQ2WL ./docs --folder /docs/ --yes
```

With no token to be found, the CLI stops with `NO_IDENTITY_TOKEN` and says which variable it looked for. A profile
can name another variable with `id_token_env`, or fix where the token comes from with `id_token_source`: `auto`,
`env`, `github` or `buildkite`.

## Next

- [Recipes: keep a folder in step](/cli/recipes/keep-a-folder-in-step/): syncing a folder from a CI job
- [Authentication](/authentication/): every way to sign in, and the rules each credential follows
- [Exit codes](/cli/exit-codes/): what a job's script can tell from how the CLI ended

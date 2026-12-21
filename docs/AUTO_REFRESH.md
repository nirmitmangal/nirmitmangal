# Automatic Profile Refresh & Event Dispatch

The profile repository (`nirmitmangal/nirmitmangal`) refreshes automatically via [`.github/workflows/update-profile.yml`](../.github/workflows/update-profile.yml).

## Built-in Triggers

1. **Daily Schedule:** Runs automatically every day at `02:00 UTC` (`cron: '0 2 * * *'`).
2. **Manual Run (`workflow_dispatch`):** Trigger anytime from **Actions → Update Profile README → Run workflow**.
3. **Profile Repo Push:** Runs when generator or collector source files (`scripts/**`, `profile/fetch.mjs`, `profile/config.json`, `package.json`) change on `main`.
4. **External Dispatch (`repository_dispatch`):** Listens for `profile-refresh` events sent from other repositories.

## Repositories with Dispatch Installed

- **None currently.** No external repositories have been modified.

## Optional: Trigger Immediate Refresh from Other Repositories

If you want pushes or releases in another repository (e.g. `TRACEWRAITH` or a newly created repository) to trigger an immediate profile refresh without waiting for the daily schedule:

1. Create a fine-grained Personal Access Token (PAT) with **Contents: Read & Write** (or **Metadata** + Actions dispatch) scoped only to `nirmitmangal/nirmitmangal`.
2. Add it to the source repository as a secret named `PROFILE_DISPATCH_TOKEN`.
3. Add `.github/workflows/notify-profile.yml` to that repository:

```yaml
name: Notify Profile Refresh

on:
  push:
    branches: [main]
  release:
    types: [published]

jobs:
  dispatch:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger profile refresh
        env:
          GH_TOKEN: ${{ secrets.PROFILE_DISPATCH_TOKEN }}
        run: |
          curl -fsSL -X POST \
            -H "Accept: application/vnd.github+json" \
            -H "Authorization: Bearer $GH_TOKEN" \
            https://api.github.com/repos/nirmitmangal/nirmitmangal/dispatches \
            -d '{"event_type":"profile-refresh"}'
```

## Optional: Full GraphQL Contribution Access

GitHub's built-in `secrets.GITHUB_TOKEN` works for public repository APIs, while `contributionsCollection` GraphQL queries for a specific user may require a user-scoped token (`read:user`) if private/restricted counts are needed. If you configure an optional `PROFILE_GH_TOKEN` repository secret, `profile/fetch.mjs` will use it automatically; otherwise it falls back to `GITHUB_TOKEN` and public GitHub data without fabricating missing fields.

# Repository guidance

This repository implements a GitHub Action that reads a tag from `GITHUB_REF` and exposes it as the `tag` output. Keep behavior and documented usage consistent.

- Keep `action.yml` inputs, outputs, runtime, and entry point aligned with the implementation in `main.js` and examples in `README.md`.
- The action uses the Node 24 runtime and CommonJS with `@actions/core`. When dependencies change, keep `package.json` and `package-lock.json` synchronized.
- Validate behavior through `.github/workflows/test.yml`. Preserve relevant coverage for tag refs, `strip_v`, the default version, and error cases. `package.json` currently defines no test script; do not assume `npm test` is available.
- Workflow changes are checked by `.github/workflows/actionlint.yml`; follow the existing workflow conventions, including explicit permissions and version-tagged actions locked to a commit SHA in `.github/workflows/actions.lock`. After changing a `uses:`, run `gh actions-lock <workflow-path>`; never edit the lockfile by hand. `time-for-new-release2.yml` is not in the lockfile, so keep its actions SHA-pinned: pushing a change to that file publishes a release. Reusable workflows are not covered by the lockfile, so keep those pinned to a commit SHA.
- Keep changes focused on action behavior, metadata, documentation, or its workflows.

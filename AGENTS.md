# Repository guidance

This repository implements a GitHub Action that reads a tag from `GITHUB_REF` and exposes it as the `tag` output, plus its semver parts as `major`, `minor`, `patch` and `prerelease`. Keep behavior and documented usage consistent.

- Keep `action.yml` inputs, outputs, and runtime aligned with the implementation in `get-tag.js` (logic) and `main.js` (entry point), and examples in `README.md`.
- The action uses the Node 24 runtime and ES modules with `@actions/core`. It runs from the committed bundle `dist/index.js`; `node_modules` is not committed. After changing the source or a dependency, run `npm ci` and `npm run build` and commit `dist`; never edit `dist` by hand. When dependencies change, keep `package.json` and `package-lock.json` synchronized.
- Validate behavior with `npm run test:coverage` (tests are in `test/`) and `.github/workflows/test.yml`, which runs the bundle, runs the tests, writes the coverage to the job summary and checks that `dist` matches the source. Preserve relevant coverage for tag refs, `strip_v`, the default version, and error cases. The `tag` output is used by many repositories, so keep it backwards compatible.
- Workflow changes are checked by `.github/workflows/actionlint.yml`; follow the existing workflow conventions, including explicit permissions and version-tagged actions locked to a commit SHA in `.github/workflows/actions.lock`. After changing a `uses:`, run `gh actions-lock`; never edit the lockfile by hand. Reusable workflows are not covered by the lockfile, so keep those pinned to a commit SHA.
- Keep changes focused on action behavior, metadata, documentation, or its workflows.

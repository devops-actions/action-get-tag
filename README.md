## Forked from [dawidd6/action-get-tag](https://github.com/dawidd6/action-get-tag) which has been an archived repo that I was relying on. Updated to fix issue with `set-output` (Deprecated). 

[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/devops-actions/action-get-tag/badge)](https://api.securityscorecards.dev/projects/github.com/devops-actions/action-get-tag)


# Get tag GitHub Action

Simple Action that have only one responsibility - output tag name (parsed from `GITHUB_REF` environment variable).

## Usage

Run this Action when a tag is pushed. On any other ref it fails, unless you set a `default` version.

```yaml
on:
  push:
    tags:
      - '*'
```

```yaml
- name: Get tag
  id: tag
  uses: devops-actions/action-get-tag@v2.1.0
  with:
    strip_v: true # Optional: Remove 'v' character from version
    default: v0.0.0 # Optional: Default version when tag not found

- name: Use tag
  env:
    TAG: ${{ steps.tag.outputs.tag }}
  run: printf '%s\n' "$TAG"
```

## Inputs

| Name | Required | Default | Description |
| --- | --- | --- | --- |
| `strip_v` | No | `false` | Set to `true` to remove a leading `v` from the `tag` output, so `v1.2.3` becomes `1.2.3`. |
| `default` | No | | Version to use when the workflow does not run on a tag. Without it, the Action fails on a ref that is not a tag. `strip_v` applies to this version too. |

## Outputs

| Name | Available in | Description | `v1.2.3-rc.1` | `nightly` |
| --- | --- | --- | --- | --- |
| `tag` | All releases | The tag name, or the `default` version. | `v1.2.3-rc.1` | `nightly` |
| `major` | v2.1.0 and later | Major version. | `1` | empty |
| `minor` | v2.1.0 and later | Minor version. | `2` | empty |
| `patch` | v2.1.0 and later | Patch version. | `3` | empty |
| `prerelease` | v2.1.0 and later | Prerelease part, empty when there is none. | `rc.1` | empty |

The version parts are filled when the tag is a full [semantic version](https://semver.org), with or without a leading `v`. For any other tag, such as `v1` or `nightly`, they are empty and the Action still succeeds. Build metadata (`+build.5`) is only part of `tag`.

## Development

The Action runs from the bundle in `dist`, so rebuild and commit it after every change to the source or the dependencies. CI checks that it is up to date.

```shell
npm ci
npm run test:coverage
npm run build
```

import assert from "node:assert/strict"
import { test } from "node:test"
import { getTag, parseVersion, run } from "../get-tag.js"

const NOT_SEMVER = { major: "", minor: "", patch: "", prerelease: "" }

test("reads the tag from a tag ref", () => {
  assert.equal(getTag({ GITHUB_REF: "refs/tags/v1.2.3" }).tag, "v1.2.3")
  assert.equal(getTag({ GITHUB_REF: "refs/tags/release/2024-01" }).tag, "release/2024-01")
  assert.equal(getTag({ GITHUB_REF: "refs/tags/refs/tags/v1" }).tag, "refs/tags/v1")
})

test("strip_v only strips one leading v, and only when it is exactly 'true'", () => {
  const strip = (tag, strip_v) => getTag({ GITHUB_REF: `refs/tags/${tag}`, INPUT_STRIP_V: strip_v }).tag

  assert.equal(strip("v1.2.3", "true"), "1.2.3")
  assert.equal(strip("vv1", "true"), "v1")
  assert.equal(strip("1.2.3", "true"), "1.2.3")
  assert.equal(strip("V1.2.3", "true"), "V1.2.3")
  assert.equal(strip("dev-v1", "true"), "dev-v1")
  for(const value of ["false", "", "True", undefined])
    assert.equal(strip("v1.2.3", value), "v1.2.3")
})

test("the default version is only used when the ref is not a tag", () => {
  assert.equal(getTag({ GITHUB_REF: "refs/heads/main", INPUT_DEFAULT: "v0.1.0" }).tag, "v0.1.0")
  assert.equal(getTag({ GITHUB_REF: "refs/tags/v2.0.0", INPUT_DEFAULT: "v0.1.0" }).tag, "v2.0.0")
})

test("strip_v and the version parts also apply to the default version", () => {
  const env = { GITHUB_REF: "refs/heads/main", INPUT_DEFAULT: "v0.1.2-dev", INPUT_STRIP_V: "true" }
  assert.deepEqual(getTag(env), {
    ref: "refs/heads/main", tag: "0.1.2-dev", major: "0", minor: "1", patch: "2", prerelease: "dev"
  })
})

test("parses semver tags with and without a leading v", () => {
  const cases = {
    "v1.2.3": ["1", "2", "3", ""],
    "10.20.30": ["10", "20", "30", ""],
    "v0.0.0": ["0", "0", "0", ""],
    "v1.2.3-rc.1": ["1", "2", "3", "rc.1"],
    "1.2.3-alpha-beta.0": ["1", "2", "3", "alpha-beta.0"],
    "v1.2.3+build.5": ["1", "2", "3", ""],
    "v1.2.3-rc.1+build-5": ["1", "2", "3", "rc.1"]
  }
  for(const [tag, [major, minor, patch, prerelease]] of Object.entries(cases))
    assert.deepEqual(parseVersion(tag), { major, minor, patch, prerelease }, tag)
})

test("leaves the version parts empty for tags that are not semver", () => {
  const tags = ["v1", "v1.2", "1.2.3.4", "V1.2.3", "vv1.2.3", "01.2.3", "v1.2.3-", "v1.2.3-01", "v1.2.3+", "release-1.2.3", "latest"]
  for(const tag of tags)
    assert.deepEqual(parseVersion(tag), NOT_SEMVER, tag)
})

test("the version parts do not depend on strip_v", () => {
  const parts = strip_v => {
    const { tag, ...version } = getTag({ GITHUB_REF: "refs/tags/vv1.2.3", INPUT_STRIP_V: strip_v })
    return version
  }
  assert.deepEqual(parts("true"), parts("false"))
})

test("reports every error case through setFailed and sets no output", () => {
  const cases = [
    [{}, "GITHUB_REF is not defined"],
    [{ GITHUB_REF: "", INPUT_DEFAULT: "v1.0.0" }, "GITHUB_REF is not defined"],
    [{ GITHUB_REF: "refs/heads/main" }, "Not a tag ref (refs/heads/main) or default version not set"],
    [{ GITHUB_REF: "refs/tag/v1", INPUT_DEFAULT: "" }, "Not a tag ref (refs/tag/v1) or default version not set"],
    [{ GITHUB_REF: "refs/tags/", INPUT_DEFAULT: "v1.0.0" }, "No tag version found"]
  ]
  for(const [env, expected] of cases) {
    const failures = []
    run(env, {
      info: () => {},
      setOutput: name => assert.fail(`unexpected output ${name}`),
      setFailed: message => failures.push(message)
    })
    assert.deepEqual(failures, [expected])
  }
})

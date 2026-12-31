// Runs the source and the bundle the way the runner does, and reads the outputs back.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")

// The bundle runs from a folder without node_modules, to prove it needs nothing else
function bundleOnly(t) {
  const dir = tempDir(t)
  fs.cpSync(path.join(root, "dist"), path.join(dir, "dist"), { recursive: true })
  return path.join(dir, "dist", "index.js")
}

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "action-get-tag-"))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

function runAction(t, script, env) {
  const outputFile = path.join(tempDir(t), "output")
  fs.writeFileSync(outputFile, "")

  // Do not leak the inputs and ref of the workflow that runs these tests
  const inherited = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(GITHUB|INPUT)_/.test(name)))
  const { status, stdout } = spawnSync(process.execPath, [script], {
    encoding: "utf8",
    env: { ...inherited, GITHUB_OUTPUT: outputFile, ...env }
  })

  // Every output is written as: name<<delimiter, value, delimiter
  const outputs = {}
  for(const [, name, , value] of fs.readFileSync(outputFile, "utf8").matchAll(/^(\w+)<<(\S+)\r?\n(.*)\r?\n\2\r?$/gm))
    outputs[name] = value
  return { status, stdout, outputs }
}

const entryPoints = {
  "main.js": () => path.join(root, "main.js"),
  "dist/index.js": bundleOnly
}

for(const [name, script] of Object.entries(entryPoints)) {
  test(`${name} sets all outputs for a semver tag`, t => {
    const result = runAction(t, script(t), { GITHUB_REF: "refs/tags/v1.2.3-rc.1", INPUT_STRIP_V: "true" })
    assert.equal(result.status, 0)
    assert.match(result.stdout, /^ref=refs\/tags\/v1\.2\.3-rc\.1\r?\ntag=1\.2\.3-rc\.1\r?$/m)
    assert.deepEqual(result.outputs, { tag: "1.2.3-rc.1", major: "1", minor: "2", patch: "3", prerelease: "rc.1" })
  })

  test(`${name} succeeds with empty version parts for a tag that is not semver`, t => {
    const result = runAction(t, script(t), { GITHUB_REF: "refs/tags/nightly" })
    assert.equal(result.status, 0)
    assert.deepEqual(result.outputs, { tag: "nightly", major: "", minor: "", patch: "", prerelease: "" })
  })

  test(`${name} fails without outputs when there is no tag and no default`, t => {
    const result = runAction(t, script(t), { GITHUB_REF: "refs/heads/main" })
    assert.equal(result.status, 1)
    assert.match(result.stdout, /::error::Not a tag ref \(refs\/heads\/main\) or default version not set/)
    assert.deepEqual(result.outputs, {})
  })
}

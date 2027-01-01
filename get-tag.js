// Semantic Versioning 2.0.0 with an optional leading "v", based on the pattern from https://semver.org
const SEMVER = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*)?$/

// Splits a tag into its semver parts. All parts are empty when the tag is not semver.
export function parseVersion(tag) {
  const [, major = "", minor = "", patch = "", prerelease = ""] = SEMVER.exec(tag) ?? []
  return { major, minor, patch, prerelease }
}

export function getTag(env) {
  const ref = env.GITHUB_REF
  const strip_v = env.INPUT_STRIP_V
  const default_version = env.INPUT_DEFAULT
  let tag

  if(!ref)
    throw "GITHUB_REF is not defined"

  if(ref.startsWith("refs/tags/"))
    tag = ref.replace(/^refs\/tags\//, "")
  else if(default_version)
    tag = default_version
  else
    throw `Not a tag ref (${ref}) or default version not set`

  if(!tag)
    throw `No tag version found`

  const version = parseVersion(tag)

  if(strip_v === "true" && tag.startsWith("v"))
    tag = tag.replace(/^v/, "")

  return { ref, tag, ...version }
}

export function run(env, core) {
  try {
    const { ref, ...outputs } = getTag(env)

    core.info(`ref=${ref}`)
    core.info(`tag=${outputs.tag}`)

    for(const [name, value] of Object.entries(outputs))
      core.setOutput(name, value)
  }
  catch (error) {
    core.setFailed(error)
  }
}

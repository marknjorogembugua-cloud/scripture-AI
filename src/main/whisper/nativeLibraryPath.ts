import { createRequire } from 'node:module'
import { join, dirname } from 'node:path'

const require = createRequire(import.meta.url)

// whisper-node-addon's prebuilt Linux .node binary links against the
// libwhisper.so/libggml.so files shipped alongside it in this directory,
// but the binary has no RPATH pointing at itself, so the dynamic linker
// can't find them unless this directory is on LD_LIBRARY_PATH.
export function getLinuxAddonLibraryDir(): string {
  const pkgDir = dirname(require.resolve('whisper-node-addon/package.json'))
  return join(pkgDir, 'platform', `linux-${process.arch}`)
}

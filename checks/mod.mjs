// Runs the mod's own tests: node checks/mod.mjs. They stay out of the mod's folder, so nobody installs them. Needs Claude Code.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const root = new URL('..', import.meta.url).pathname.replaceAll('%20', ' '), copy = mkdtempSync(join(tmpdir(), 'pond-'))
try {
  cpSync(root + 'plugin', copy, { recursive: true })
  cpSync(root + 'checks/mod.test.tsx', join(copy, 'hooks/mod.test.tsx'))
  execFileSync('claude', ['plugin', 'test', copy], { stdio: 'inherit' })
} catch { process.exitCode = 1 } finally { rmSync(copy, { recursive: true, force: true }) }

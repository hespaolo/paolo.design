#!/usr/bin/env node
/**
 * Runs vitest with the flag Node < 22.12 needs to require() an ES module.
 *
 * Why this exists: jsdom@28 pulls in html-encoding-sniffer@6 -> @exodus/bytes,
 * which is ESM-only. Node gained transparent require(esm) in 22.12 / 20.19;
 * below that the whole suite dies with ERR_REQUIRE_ESM before a single test
 * runs. `--experimental-require-module` turns that support on early.
 *
 * This is a stopgap, not a fix. Vite 7 already declares
 * `^20.19.0 || >=22.12.0` in its engines field, so the local Node is below the
 * minimum for the build too. Once Node is upgraded, delete this file and call
 * `vitest` directly again.
 *
 * It is a script rather than an inline `NODE_OPTIONS=... vitest` because npm
 * runs scripts through cmd.exe on Windows, where that POSIX prefix is a syntax
 * error.
 */
import { spawn } from 'node:child_process'

const [major, minor] = process.versions.node.split('.').map(Number)
const needsFlag = major < 20 || (major === 20 && minor < 19) || (major === 22 && minor < 12)

const nodeOptions = [process.env.NODE_OPTIONS, needsFlag ? '--experimental-require-module' : '']
  .filter(Boolean)
  .join(' ')

if (needsFlag) {
  console.log(
    `[run-tests] Node ${process.versions.node} < 22.12: adding --experimental-require-module`,
  )
}

const child = spawn('npx', ['vitest', ...process.argv.slice(2)], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, NODE_OPTIONS: nodeOptions },
})

child.on('exit', code => process.exit(code ?? 1))

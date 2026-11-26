#!/usr/bin/env node
// Source: public/suzanne.glb → Output: public/suzanne.meshopt.glb (Meshopt via gltf-transform optimize).
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const input = path.join(root, 'public', 'suzanne.glb')
const output = path.join(root, 'public', 'suzanne.meshopt.glb')

const result = spawnSync(
  'pnpm',
  ['exec', 'gltf-transform', 'optimize', input, output, '--compress', 'meshopt'],
  { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' },
)

process.exit(result.status ?? 1)

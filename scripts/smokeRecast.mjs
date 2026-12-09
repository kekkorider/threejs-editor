/**
 * P12 Milestone 1 smoke: WASM init must resolve once.
 * Run: node scripts/smokeRecast.mjs
 */
import { init } from 'recast-navigation'

await init()
console.log('[smoke-recast] init ok')

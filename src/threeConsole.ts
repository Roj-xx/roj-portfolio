import { setConsoleFunction } from 'three'

// @react-three/fiber 9.8.2 (latest) still constructs THREE.Clock, which three r183+ flags as deprecated.
// Drop only that one library-internal notice; every other three.js log/warn/error passes through untouched.
// shortcut: remove this file once R3F switches to THREE.Timer.
const CLOCK_DEPRECATION = 'THREE.Clock: This module has been deprecated'

setConsoleFunction((type: 'log' | 'warn' | 'error', message: string, ...params: unknown[]) => {
  if (type === 'warn' && message.startsWith(CLOCK_DEPRECATION)) return
  console[type](message, ...params)
})

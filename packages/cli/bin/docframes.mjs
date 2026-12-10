#!/usr/bin/env node
// Registers tsx so the CLI (and the user's *.diagram.ts / *.flow.ts files) load as TypeScript.
import { register } from "tsx/esm/api"

register()
await import("../src/bin.ts")

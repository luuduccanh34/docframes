import type { Issue } from "@docframes/diagram/validate"

export const red = (s: string) => `\x1b[31m${s}\x1b[0m`
export const green = (s: string) => `\x1b[32m${s}\x1b[0m`
export const yellow = (s: string) => `\x1b[33m${s}\x1b[0m`
export const dim = (s: string) => `\x1b[2m${s}\x1b[0m`
export const bold = (s: string) => `\x1b[1m${s}\x1b[0m`

export function printIssues(file: string, target: string, issues: Issue[], level: "error" | "warning" = "error") {
  console.log(`\n${level === "error" ? red("✗") : yellow("!")} ${bold(target)} ${dim(file)}`)
  for (const issue of issues) {
    console.log(`  ${issue.path || "(root)"}: ${issue.message}`)
    if (issue.hint) console.log(`    ${dim("hint:")} ${issue.hint}`)
  }
}

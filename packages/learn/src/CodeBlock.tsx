import { codeToHtml } from "shiki"
import { CopyButton } from "./CopyButton"

export type CodeBlockProps = {
  code: string
  lang?: string
  title?: string
  /** 1-based lines to highlight, e.g. [3, 4, 5]. */
  highlight?: number[]
  showLineNumbers?: boolean
}

/**
 * Server component: highlights at build/render time with Shiki (no client JS except Copy).
 * The panel is dark in both themes (token --code-background); Shiki colors only the tokens.
 */
export async function CodeBlock({ code, lang = "text", title, highlight = [], showLineNumbers = true }: CodeBlockProps) {
  const source = code.replace(/\n$/, "")
  const focus = new Set(highlight)
  let html: string
  try {
    html = await codeToHtml(source, {
      lang,
      theme: "github-dark-default",
      transformers: [
        {
          line(node, line) {
            node.properties["data-line"] = line
            if (focus.has(line)) node.properties["data-focus"] = ""
          },
          pre(node) {
            delete node.properties.style
            delete node.properties.tabindex
          },
        },
      ],
    })
  } catch {
    html = `<pre><code>${escapeHtml(source)}</code></pre>`
  }
  return (
    <figure className="docframes-codeblock not-prose" data-focus={focus.size > 0 || undefined} data-numbers={showLineNumbers || undefined}>
      <figcaption className="docframes-codeblock__bar">
        <span>{title ?? ""}</span>
        <span className="flex items-center gap-2">
          <span>{lang}</span>
          <CopyButton text={source} />
        </span>
      </figcaption>
      <div className="docframes-codeblock__body" dangerouslySetInnerHTML={{ __html: html }} />
    </figure>
  )
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

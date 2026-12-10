# @docframes/cli

docframes CLI: validate diagrams/flows with repair hints, export JSON Schemas and catalogs, scaffold files.

```bash
pnpm dlx @docframes/cli init site   # a learning site, ready to run
cd site && pnpm install && pnpm dev
```

In a site, `pnpm docframes guide` prints the folder with the rules, recipes and schemas for AI agents, and `pnpm docframes` lists every command.

Part of [Docframes](https://github.com/luuduccanh34/docframes): document design frames that AI can fill. The package ships TypeScript source, so list it in Next.js `transpilePackages`.

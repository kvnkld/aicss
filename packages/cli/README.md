# @aicss/cli

Install AICSS components as source files. Free components need no account.
Pro recipes are fetched from aicss.dev and are not bundled in this package.

For React imports without copying files, use `@aicss/react` instead.

```bash
npx @aicss/cli list
npx @aicss/cli add thinking-state
npx @aicss/cli add thinking-state --framework vue
npx @aicss/cli add thinking-state --force
npx @aicss/cli add image-generation   # requires AICSS_TOKEN
```

Files go to `components/aicss/<component>/`. With `--dir src/components` they go to
`src/components/aicss/<component>/`. Every component ships for React, Vue
and Svelte, extra variants for React only. If a framework is missing, the CLI says so and writes nothing.

Existing files are skipped. Use `--force` to overwrite.

MIT for the CLI. Installed Pro components are covered by the AICSS terms.


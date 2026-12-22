# AICSS

React UI components for AI agent conversations, plus a CLI. MIT licensed.

Live docs and previews: [https://www.aicss.dev](https://www.aicss.dev)

This repository is the **public package source**. The AICSS website is private.

## Install

```bash
# npm (React)
npm install @aicss/react

# shadcn
npx shadcn@latest add https://www.aicss.dev/r/thinking-state.json

# CLI (React, Vue, or Svelte files)
npx @aicss/cli add thinking-state
npx @aicss/cli add thinking-state --framework vue
```

Files land in `components/aicss/<component>/`, one folder per component.

```tsx
import { ThinkingState } from "@aicss/react/thinking-state";
```

Most free components are on npm. Every free component is available through shadcn and the CLI. They come in React, Vue and Svelte; extra variants are React only. Pro components are not on npm; use `@aicss/cli` with `AICSS_TOKEN` from [your account](https://www.aicss.dev/account).

Packages in this repo:

- [`packages/react`](./packages/react) → `@aicss/react`
- [`packages/cli`](./packages/cli) → `@aicss/cli`

## License

MIT. See [LICENSE](./LICENSE).

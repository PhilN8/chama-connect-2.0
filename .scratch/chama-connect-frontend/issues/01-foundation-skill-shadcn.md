# 01: Branch, guidance skill, and shadcn foundation

**What to build:** A clean feature branch with the Modern Web Guidance skill installed, the frontend dependencies in place, and the preserved emerald/glass design system, fonts, providers, toast notifications, and Base UI shadcn primitives ready to build screens on.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [x] Work is on a new `feat/frontend-port` branch created from `main`; the accidental generated-route-tree diff is restored
- [x] The raw legacy folder remains untracked and is never committed
- [x] Modern Web Guidance is installed project-locally through the existing Skills CLI and the skill files plus lockfile update are committed
- [x] Required frontend dependencies for shadcn Base UI components, animations, icons, toasts, tables, and fonts are installed
- [x] shadcn is configured for the Base UI flavor and future component additions with the project alias
- [x] Preserved Tailwind tokens, dark tokens, animation styles, and Geist fonts render through the TanStack Start root document
- [x] TanStack Query provider and toast renderer wrap the application
- [x] Formatting, lint, typecheck, existing tests, and production build pass

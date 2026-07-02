# 🤖 AI Collaboration Log

This document is a transparent account of how AI tools were used to build this uptime monitor, per the assignment brief.

---

## AI Tech Stack

| Tool | Role |
|---|---|
| **Antigravity IDE (Google DeepMind)** | Primary pair-programming assistant — architecture decisions, code generation, debugging |
| **Underlying model:** Claude Sonnet (Anthropic) | Used for the majority of code generation and explanation |

---

## How the Session Worked

The session was intentionally structured as a learning collaboration, not just code generation. The AI walked through architecture decisions interactively before writing any code, offering two options with explicit tradeoffs for each major decision:

- **Backend language:** Node.js/TypeScript vs Python/FastAPI → chose Node.js/TS
- **Database:** PostgreSQL vs SQLite → chose PostgreSQL
- **Scheduler:** In-memory `setInterval` loop vs BullMQ + Redis queue → chose in-memory loop

After I made those decisions, the AI built each layer with inline explanations of every design choice.

---

## The Prompts That Shipped It

### 1. Initial Architecture Prompt
> *"I'm building a full-stack uptime monitor as a take-home assignment. Backend API to register URLs, ping each every ~60s, store status code, response time, and timestamp. Frontend showing each URL's current status (up/down) and latest response time. Docker Compose to run backend + frontend + DB. Must detect both up (e.g. https://example.com) and down (invalid/unreachable URL) states."*

This produced the initial architecture discussion — routes, data model, and technology options.

### 2. Stack Decision
> *"Node.js/TS, PostgreSQL, In-Memory Loop"*

One line. The AI then built the full backend scaffold from this.

### 3. Frontend Generation
> *"i have to submit by tomorrow eod"*

When I indicated deadline pressure, the AI shifted from Socratic teaching mode to generation mode — building the full frontend (React + Vite + custom hooks + components) with post-generation explanations for each piece.

### 4. Explanation Request
> *"can u help me understand this"* → *"The overall project — how all the pieces connect end-to-end"*

Used to get a plain-English walkthrough of how the three containers communicate, the data journey from URL registration to ping result display, and why the scheduler and API server share one Node.js process.

---

## Where the AI Generated Bad Code / Course Corrections

### Issue 1: Wrong Vite scaffold — `main.ts` instead of `main.tsx`, missing React

**What happened:** The AI ran `npm create vite@latest . -- --template react-ts` to scaffold the frontend. The Vite 8.x template generated `main.ts` (vanilla TypeScript) instead of `main.tsx` (React), and did not install `react` or `react-dom` as dependencies. The build failed with:

```
Error: Rolldown failed to resolve import "react" from "src/main.tsx"
```

**How it was caught:** The AI ran `npm run build` immediately after scaffolding and caught the error from the build output rather than shipping broken code.

**Fix applied:** The AI:
1. Wrote a correct `src/main.tsx` with proper React 18 `createRoot` entry point
2. Ran `npm install react react-dom` to add the missing runtime dependencies
3. Ran `npm install -D @vitejs/plugin-react @types/react @types/react-dom` for the missing dev dependencies

### Issue 2: `tsconfig.json` — `verbatimModuleSyntax` broke standard imports

**What happened:** The Vite-generated `tsconfig.json` included `"verbatimModuleSyntax": true`, which requires every type import to use `import type { ... }` syntax. Our components used plain `import { Target }` which caused TypeScript to fail with:

```
error TS1484: 'Target' is a type and must be imported using a type-only import
when 'verbatimModuleSyntax' is enabled.
```

Additionally, the generated tsconfig had no `"jsx": "react-jsx"` setting and no `"strict": true`, making it incompatible with our component files.

**Fix applied:** Replaced the entire generated tsconfig with a clean configuration that:
- Added `"jsx": "react-jsx"`
- Added `"strict": true` and `"esModuleInterop": true`
- Removed `"verbatimModuleSyntax"`, `"erasableSyntaxOnly"`, and `"noUnusedLocals"` (which would have caused noise during development)

### Issue 3: `import.meta.env` not typed

**What happened:** The `api.ts` file used `import.meta.env.VITE_API_URL` — a Vite-specific global that TypeScript doesn't know about without a type declaration. This caused:

```
error TS2339: Property 'env' does not exist on type 'ImportMeta'
```

**Fix applied:** Created `src/vite-env.d.ts` with the single line:
```typescript
/// <reference types="vite/client" />
```

This tells TypeScript to include Vite's built-in type declarations, which define `ImportMeta.env` and all `VITE_*` environment variables.

---

## What I Learned from the AI Collaboration

The AI was most useful for:
- **Boilerplate elimination** — the DB pool, migration runner, and Express wiring that follows known patterns
- **Catching edge cases I'd have missed** — the three failure modes (`TIMEOUT`, `DNS_FAILURE`, `MALFORMED_URL`) and the `validateStatus: () => true` axios option that prevents 4xx/5xx from being thrown as errors
- **Explaining tradeoffs honestly** — e.g., explaining that `Promise.all` short-circuits on failure while `Promise.allSettled` doesn't, and why the latter is correct for a ping scheduler

The AI was least useful when the **scaffold tooling behaved differently than its training data expected** (Vite 8.x vs older template structure) — requiring iterative debugging via actual build output rather than static knowledge.

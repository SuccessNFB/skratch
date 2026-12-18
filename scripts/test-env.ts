import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Test-only environment. Bun does not load .env.local for `bun test`, and the
 * auth server builds its JWT issuer from BETTER_AUTH_URL at import time: an
 * empty value throws "Invalid URL" between tests. A localhost default keeps
 * the run clean. DATABASE_URL is left alone on purpose: no test connects to a
 * database, and Better Auth logs its own "not set" notice and carries on.
 */
process.env.BETTER_AUTH_URL ??= "http://localhost:3000";

// Next.js requires AsyncLocalStorage on globalThis before any server module
// loads. Bun does not expose it there by default; without this, a test that
// imports next/server first caches Next's FakeAsyncLocalStorage, and a later
// import of next/dist/server/node-environment makes every console call throw
// "Invariant: AsyncLocalStorage accessed in runtime where it is not available".
(globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage ??= AsyncLocalStorage;

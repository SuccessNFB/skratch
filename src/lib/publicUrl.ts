/**
 * The address visitors use, for the files that crawlers and AI readers fetch
 * (robots.txt, sitemap.xml, llms.txt). Read at runtime, never baked at build
 * time: the public demo and a self-hosted install share the same code but not
 * the same name.
 */

export function publicOrigin(env: Record<string, string | undefined> = process.env): string {
  // BETTER_AUTH_URL is read at runtime; NEXT_PUBLIC_APP_URL can be baked at
  // build time, so the runtime value wins when both are present.
  const configured = env.BETTER_AUTH_URL ?? env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return configured.replace(/\/+$/, "");
}

export function publicUrl(path: string, env?: Record<string, string | undefined>): string {
  return `${publicOrigin(env)}${path.startsWith("/") ? path : `/${path}`}`;
}

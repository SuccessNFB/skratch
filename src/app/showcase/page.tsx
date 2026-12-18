import { and, eq, sql } from "drizzle-orm";
import ShowcaseClient from "@/components/showcase/ShowcaseClient";
import { requirePageOrgContext } from "@/lib/auth/context";
import { members, organizations } from "@/lib/auth/schema";
import { db } from "@/lib/db";
import { loadNightStory } from "@/lib/showcase/night";
import { runInOrganization } from "@/lib/tenancy/scope";

export const dynamic = "force-dynamic";
export const metadata = { title: "Overnight demo" };

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-xl flex-col items-center justify-center px-6 text-center">
      <h1 className="text-xl font-semibold text-text-strong-950">{title}</h1>
      <p className="mt-2 text-sm text-text-soft-400">{body}</p>
    </div>
  );
}

export default async function ShowcasePage() {
  const ctx = await requirePageOrgContext();

  const [demo] = await db
    .select({ id: organizations.id, name: organizations.name, slug: organizations.slug })
    .from(organizations)
    .where(sql`${organizations.metadata}::jsonb ->> 'demo' = 'true'`)
    .limit(1);
  if (!demo) {
    return (
      <Notice
        title="The showcase is not set up on this account yet"
        body="Ask your ICEKEY contact to prepare the demo on this workspace."
      />
    );
  }

  const [member] = await db
    .select({ id: members.id })
    .from(members)
    .where(and(eq(members.userId, ctx.userId), eq(members.organizationId, demo.id)))
    .limit(1);
  if (!member) {
    return (
      <Notice
        title="You are not in the demo workspace"
        body={`Ask your ICEKEY contact to add you to "${demo.name}", then open this page again.`}
      />
    );
  }

  const story = await runInOrganization(demo.id, () => loadNightStory(demo.id));
  if (!story) {
    return (
      <Notice
        title="The showcase is being prepared"
        body="The night replay is not ready on this account. Ask your ICEKEY contact to finish the setup."
      />
    );
  }

  return <ShowcaseClient story={story} active={ctx.organizationId === demo.id} demoOrgId={demo.id} />;
}

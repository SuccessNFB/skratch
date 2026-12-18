/**
 * Adds the "3 AM" story to an existing Northwind demo workspace: a prospect
 * answers by email and WhatsApp in the middle of the night, the agent replies
 * within a minute on both channels, and the CRM record is qualified with a
 * call booked for the morning — what /showcase plays back.
 *
 *   bun --conditions=react-server scripts/db/demo-night-story.ts
 *
 * A fresh scripts/db/seed-demo.ts already writes this story; run this one on
 * a demo seeded before that step existed. Safe to re-run: it rewrites only
 * its own messages (idempotency keys prefixed "demo-night-").
 */
import { eq } from "drizzle-orm";
import { writeNightStory } from "./demo/nightStory";

const ORG_SLUG = "northwind-demo";
const ORG_NAME = "Northwind";

async function main() {
  const { db } = await import("@/lib/db");
  const { organizations } = await import("@/lib/auth/schema");

  const [org] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.slug, ORG_SLUG))
    .limit(1);
  if (!org) throw new Error(`No "${ORG_NAME}" workspace. Run scripts/db/seed-demo.ts first.`);

  const story = await writeNightStory(org.id, new Date());
  if (!story) throw new Error(`No qualified prospect with a WhatsApp thread in "${ORG_NAME}".`);

  console.log(`Night story ready for ${story.personName} (${story.recordId}).`);
  console.log(`  email + WhatsApp night: ${story.first}`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

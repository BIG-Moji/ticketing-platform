import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema });

  const [user] = await db
    .insert(schema.users)
    .values({ email: "organizer@example.com", name: "Demo Organizer", role: "organizer" })
    .onConflictDoNothing()
    .returning();
  if (!user) {
    console.log("Seed data already present, nothing to do.");
    await pool.end();
    return;
  }

  const [organizer] = await db
    .insert(schema.organizers)
    .values({
      userId: user.id,
      name: "Jazz Collective GH",
      slug: "jazz-collective-gh",
      approved: true,
    })
    .returning();

  const [event] = await db
    .insert(schema.events)
    .values({
      organizerId: organizer.id,
      title: "Accra Jazz Night",
      slug: "accra-jazz-night",
      description: "An evening of live jazz.",
      venue: "Alliance Française",
      city: "Accra",
      startsAt: new Date("2026-12-19T19:00:00Z"),
      status: "published",
    })
    .returning();

  await db.insert(schema.ticketTiers).values([
    { eventId: event.id, name: "Regular", priceMinor: 15000, quantityTotal: 200 },
    { eventId: event.id, name: "VIP", priceMinor: 40000, quantityTotal: 50 },
  ]);

  console.log("Seeded 1 organizer, 1 event, 2 ticket tiers.");
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

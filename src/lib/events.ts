import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

export type EventCard = {
  id: string;
  slug: string;
  title: string;
  venue: string;
  city: string;
  startsAt: Date;
  organizerName: string;
  fromPriceMinor: number;
};

// Sample events so the site renders before a database is connected.
const SAMPLE_EVENTS: EventCard[] = [
  {
    id: "s1",
    slug: "accra-jazz-night",
    title: "Accra Jazz Night",
    venue: "Alliance Française",
    city: "Accra",
    startsAt: new Date("2026-12-19T19:00:00Z"),
    organizerName: "Jazz Collective GH",
    fromPriceMinor: 15000,
  },
  {
    id: "s2",
    slug: "tech-founders-meetup",
    title: "Tech Founders Meetup",
    venue: "Impact Hub",
    city: "Accra",
    startsAt: new Date("2026-12-12T14:00:00Z"),
    organizerName: "Startup Ghana Network",
    fromPriceMinor: 0,
  },
  {
    id: "s3",
    slug: "beach-party-labadi",
    title: "Year-End Beach Party",
    venue: "Labadi Beach",
    city: "Accra",
    startsAt: new Date("2026-12-31T16:00:00Z"),
    organizerName: "Vibes Events",
    fromPriceMinor: 20000,
  },
];

export async function getUpcomingEvents(): Promise<{
  events: EventCard[];
  usingSampleData: boolean;
}> {
  if (!process.env.DATABASE_URL) {
    return { events: SAMPLE_EVENTS, usingSampleData: true };
  }

  const db = getDb();
  const rows = await db
    .select({
      id: schema.events.id,
      slug: schema.events.slug,
      title: schema.events.title,
      venue: schema.events.venue,
      city: schema.events.city,
      startsAt: schema.events.startsAt,
      organizerName: schema.organizers.name,
    })
    .from(schema.events)
    .innerJoin(schema.organizers, eq(schema.events.organizerId, schema.organizers.id))
    .where(eq(schema.events.status, "published"))
    .orderBy(asc(schema.events.startsAt));

  const tiers = await db.select().from(schema.ticketTiers);
  const minPrice = new Map<string, number>();
  for (const t of tiers) {
    const current = minPrice.get(t.eventId);
    if (current === undefined || t.priceMinor < current) {
      minPrice.set(t.eventId, t.priceMinor);
    }
  }

  return {
    events: rows.map((r) => ({ ...r, fromPriceMinor: minPrice.get(r.id) ?? 0 })),
    usingSampleData: false,
  };
}

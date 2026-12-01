import { Suspense } from "react";
import { connection } from "next/server";
import { getUpcomingEvents } from "@/lib/events";
import { formatMoney } from "@/lib/money";

function formatDate(d: Date) {
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Accra",
  });
}

async function EventList() {
  // Read events at request time so new events show up immediately.
  await connection();
  const { events, usingSampleData } = await getUpcomingEvents();

  return (
    <>
      {usingSampleData && (
        <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Showing sample events. Set DATABASE_URL to load real ones.
        </p>
      )}

      {events.length === 0 ? (
        <p className="mt-6 text-neutral-500">No upcoming events yet.</p>
      ) : (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => (
            <li
              key={e.id}
              className="overflow-hidden rounded-xl border bg-white shadow-sm"
            >
              <div className="h-32 bg-gradient-to-br from-neutral-800 to-neutral-500" />
              <div className="p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                  {formatDate(e.startsAt)}
                </p>
                <h3 className="mt-1 text-lg font-semibold">{e.title}</h3>
                <p className="text-sm text-neutral-600">
                  {e.venue}, {e.city}
                </p>
                <p className="mt-1 text-xs text-neutral-500">by {e.organizerName}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-sm font-semibold">
                    {e.fromPriceMinor === 0
                      ? "Free"
                      : `From ${formatMoney(e.fromPriceMinor)}`}
                  </span>
                  <span className="rounded-full border px-3 py-1 text-sm text-neutral-400">
                    Tickets soon
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function EventListSkeleton() {
  return (
    <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {[0, 1, 2].map((i) => (
        <li key={i} className="h-64 animate-pulse rounded-xl border bg-neutral-200" />
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <span className="text-xl font-bold tracking-tight">TicketHub</span>
          <nav className="flex items-center gap-4 text-sm">
            <a href="#events" className="hover:underline">
              Events
            </a>
            <a
              href="#"
              className="rounded-full bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700"
            >
              Sell tickets
            </a>
          </nav>
        </div>
      </header>

      <section className="bg-neutral-900 text-white">
        <div className="mx-auto max-w-5xl px-4 py-16">
          <h1 className="max-w-xl text-4xl font-bold leading-tight sm:text-5xl">
            Find events. Pay with Mobile Money. Walk in with a QR code.
          </h1>
          <p className="mt-4 max-w-lg text-neutral-300">
            Buy tickets in seconds, or create your own event and start selling today.
          </p>
        </div>
      </section>

      <main id="events" className="mx-auto max-w-5xl px-4 py-10">
        <h2 className="text-2xl font-semibold">Upcoming events</h2>
        <Suspense fallback={<EventListSkeleton />}>
          <EventList />
        </Suspense>
      </main>
    </div>
  );
}

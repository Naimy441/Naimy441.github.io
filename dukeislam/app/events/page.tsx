import type { Metadata } from "next";
import { getEventsPayload } from "@/lib/events";
import { EventsView } from "@/components/events/events-view";

export const metadata: Metadata = {
  title: "Duke Muslim Life Events & Activities",
  description:
    "Upcoming Duke Islam community events, Jummah prayer schedules, and Muslim Life student gatherings at Duke University.",
  alternates: { canonical: "https://dukeislam.org/events" },
  keywords: [
    "Duke Islam events",
    "Duke Muslim Life",
    "Duke MSA",
    "Duke Jummah",
    "Duke University Muslim events",
  ],
};

export default async function EventsPage() {
  const payload = await getEventsPayload();

  return (
    <div className="wrap pt-28 md:pt-36">
      <h1 className="title-page">Events</h1>
      <p className="mt-4 max-w-xl text-[17px] text-muted-foreground md:text-[19px]">
        What the Center for Muslim Life, MSA and other campus groups have planned.
      </p>
      <EventsView payload={payload} />
    </div>
  );
}

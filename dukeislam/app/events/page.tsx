import type { Metadata } from "next";
import { getEventsPayload } from "@/lib/events";
import { EventsView } from "@/components/events/events-view";
import { PageHeader } from "@/components/page-header";
import { SampleNotice } from "@/components/sample-notice";

export const metadata: Metadata = {
  title: "Duke Muslim Life Events & Activities",
  description:
    "Upcoming Duke Islam community events, Jummah prayer schedules, and Muslim Life student gatherings at Duke University.",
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
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <PageHeader
        eyebrow="Live from DukeGroups"
        title="Events"
        description="Muslim Life events from CML, MSA and other campus groups."
      />
      {payload.sample && (
        <SampleNotice className="-mt-2 mb-4">Local preview: real past events, moved to the coming weeks</SampleNotice>
      )}
      <EventsView payload={payload} />
    </div>
  );
}

import type { Metadata } from "next";
import { TodayHero } from "@/components/home/today-hero";
import { AsrChoice } from "@/components/prayer/asr-choice";
import { MonthTable } from "@/components/prayer/month-table";
import { Jumuah } from "@/components/prayer/jumuah";
import { Qibla } from "@/components/prayer/qibla";
import { getEventsPayload } from "@/lib/events";
import { getPrayerMonths, getUpcomingPrayerDays } from "@/lib/prayer";
import { isJumuah } from "@/lib/series";

export const metadata: Metadata = {
  title: "Duke Prayer Times, Jumu’ah & Qibla",
  description:
    "Fajr, Dhuhr, Asr, Maghrib and Isha for every day this month at Duke University, with Jumu’ah and a qibla compass.",
  alternates: { canonical: "https://dukeislam.org/prayers" },
  keywords: ["Duke prayer times", "Durham prayer times", "Duke Jummah", "Duke qibla", "Duke Islam"],
};

export default async function PrayersPage() {
  const [days, { upcoming }, ahead] = await Promise.all([
    getPrayerMonths(2),
    getEventsPayload(),
    getUpcomingPrayerDays(),
  ]);
  const jumuah = upcoming.filter(isJumuah);

  return (
    <>
      {ahead.length > 0 ? (
        <TodayHero days={ahead} jumuah={jumuah.slice(0, 6)} />
      ) : (
        <div className="wrap pt-28 md:pt-36">
          <h1 className="title-page">Prayer times</h1>
        </div>
      )}
      <div className="wrap mt-16 md:mt-24">
        <h2 className="title-section">The whole month</h2>
        <p className="mt-2 text-[17px] text-muted-foreground">
          For Duke’s campus in Durham, by the ISNA method.
        </p>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-12 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
          <MonthTable days={days} />
          <div className="no-print space-y-12 lg:sticky lg:top-24 lg:self-start">
            <Jumuah events={jumuah} />
            {days.some((d) => d.asrHanafi) && <AsrChoice />}
            <Qibla />
          </div>
        </div>
      </div>
    </>
  );
}

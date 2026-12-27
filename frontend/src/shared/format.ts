const moment = new Intl.DateTimeFormat("nl-BE", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Brussels",
});

/** For example "28 december om 21:15". Built from parts, so the server and the browser give the same text. */
export function formatMoment(iso: string): string {
  const parts = Object.fromEntries(moment.formatToParts(new Date(iso)).map(({ type, value }) => [type, value]));
  return `${parts.day} ${parts.month} om ${parts.hour}:${parts.minute}`;
}

const day = new Intl.DateTimeFormat("nl-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** For example "zaterdag 2 januari". The day has no time, so it must not move to another time zone. */
export const formatDay = (isoDay: string) => day.format(new Date(`${isoDay}T00:00:00Z`));

const percent = new Intl.NumberFormat("nl-BE", { maximumFractionDigits: 1 });

export const formatPercent = (value: number) => `${percent.format(value)}%`;

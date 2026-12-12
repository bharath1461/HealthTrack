export type Medication = {
  id: string;
  medicationId: string;
  weekly: boolean;
  active: boolean;
  name: string;
  dose: string;
  time: string;
  start: string;
  end?: string;
  alert: boolean;
};
export type Reading = {
  kind: number;
  value: string;
  day: string;
  time: string;
};
export type Journal = {
  ids: Record<string, string>;
  meds: Medication[];
  logs: Record<string, "Taken" | "Skipped" | "Missed">;
  readings: Reading[];
};
export const labels = ["Heart rate", "Blood pressure", "Weight"];
export const units = ["bpm", "mmHg", "kg"];
export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shift(day: string, n: number) {
  const d = new Date(day + "T12:00");
  d.setDate(d.getDate() + n);
  return dateKey(d);
}
export function pretty(
  day: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) {
  return new Date(day + "T12:00").toLocaleDateString("en-US", options);
}
export function clock(time: string) {
  const h = Number(time.slice(0, 2));
  return (h % 12 || 12) + time.slice(2) + (h >= 12 ? " PM" : " AM");
}

export function doseHistory({ meds, logs }: Journal) {
  const byId = new Map(meds.map((med) => [med.id, med]));
  return Object.entries(logs).flatMap(([key, detail]) => {
    // Only the first colon separates the day. A schedule ID can end in @HH:MM.
    const separator = key.indexOf(":");
    if (separator < 1) return [];
    const med = byId.get(key.slice(separator + 1));
    if (!med) return [];
    return [{
      day: key.slice(0, separator),
      time: med.time,
      title: med.name + " · " + med.dose,
      detail,
      type: "Doses",
    }];
  });
}

export function schedule(data: Journal, day: string) {
  return data.meds
    .filter(
      (m) =>
        data.logs[day + ":" + m.id] ||
        (m.active &&
          m.start <= day &&
          (!m.end || m.end >= day) &&
          (!m.weekly ||
            new Date(m.start + "T12:00").getDay() ===
              new Date(day + "T12:00").getDay())),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
}

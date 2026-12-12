import { type Journal, shift } from "./journal";
export function sample(today: string): Journal {
  const meds = [
    ["Vitamin D3", "1 softgel", "08:00"],
    ["Metformin", "500 mg", "09:00"],
    ["Omega-3", "1 capsule", "14:00"],
    ["Magnesium", "200 mg", "21:00"],
  ].map(([name, dose, time], i) => ({
    id: String(i),
    medicationId: String(i),
    weekly: false,
    active: true,
    name,
    dose,
    time,
    start: shift(today, -29),
    alert: true,
  }));
  const logs: Journal["logs"] = {};
  const readings: Journal["readings"] = [];
  const series = [
    [68, 71, 70, 67, 69, 76, 73, 71, 72, 69, 70, 77, 74, 72],
    [113, 114, 119, 118, 115, 116, 123, 120, 118, 119, 114, 116, 120, 118],
    [
      68.1, 67.9, 68.1, 68.9, 68.6, 68.4, 68.5, 68.2, 67.9, 68.3, 68.4, 68.9,
      68.4, 68.6,
    ],
  ];
  for (let i = 29; i >= 0; i--) {
    const day = shift(today, -i);
    const taken = [2, 4, 3, 4, 4, 3, 4][i % 7];
    meds.forEach((m, j) => {
      if (i || j < taken)
        logs[day + ":" + m.id] = j < taken ? "Taken" : "Skipped";
    });
    series.forEach((values, kind) => {
      const value = values[13 - (i % 14)];
      readings.push({
        day,
        time: "09:15",
        kind,
        value: kind === 1 ? value + "/" + (value - 40) : String(value),
      });
    });
  }
  return { meds, logs, readings, ids: {} };
}

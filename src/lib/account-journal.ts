import { createClient } from "./supabase/client";
import { type Journal, type Medication, dateKey, units } from "./journal";

export const types = [
  "heart_rate",
  "bp_systolic",
  "weight",
  "sleep",
  "steps",
  "mood",
  "bp_diastolic",
];
export const names = [
  "Heart rate",
  "Blood pressure",
  "Weight",
  "Sleep",
  "Steps",
  "Mood",
  "Diastolic pressure",
];
export const measures = [...units, "hours", "steps", "/10", "mmHg"];
function local(iso: string) {
  const date = new Date(iso);
  return { day: dateKey(date), time: date.toTimeString().slice(0, 5) };
}

export async function loadAccount(uid: string): Promise<Journal> {
  const db = createClient();
  const [prescriptions, doses, metrics] = await Promise.all([
    db
      .from("medications")
      .select(
        "id,name,dosage,timings,frequency,start_date,end_date,is_active,created_at",
      )
      .eq("user_id", uid),
    db
      .from("dose_logs")
      .select("id,medication_id,scheduled_time,status")
      .eq("user_id", uid)
      .order("scheduled_time", { ascending: false })
      .limit(1000),
    db
      .from("health_logs")
      .select("type,value,recorded_at")
      .eq("user_id", uid)
      .order("recorded_at", { ascending: false })
      .limit(1000),
  ]);
  if (prescriptions.error || doses.error || metrics.error)
    throw Error("Load failed");
  const result: Journal = { meds: [], logs: {}, ids: {}, readings: [] };
  for (const med of prescriptions.data) {
    const times: string[] = Array.isArray(med.timings) ? med.timings : [];
    for (const time of new Set(
      times
        .map((t) => t.slice(0, 5))
        .filter((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)),
    )) {
      const id = med.id + "@" + time;
      result.meds.push({
        id,
        medicationId: med.id,
        name: med.name,
        dose: med.dosage,
        time,
        start: med.start_date || dateKey(new Date(med.created_at)),
        end: med.end_date,
        weekly: med.frequency?.toLowerCase() === "weekly",
        active: med.is_active && med.frequency?.toLowerCase() !== "as needed",
        alert: true,
      });
    }
  }
  for (const dose of doses.data) {
    const { day, time } = local(dose.scheduled_time);
    const id = dose.medication_id + "@" + time;
    const key = day + ":" + id;
    const med = prescriptions.data.find((m) => m.id === dose.medication_id);
    if (!med) continue;
    if (!result.meds.some((m) => m.id === id)) {
      result.meds.push({
        id,
        medicationId: med.id,
        name: med.name,
        dose: med.dosage,
        time,
        start: day,
        weekly: false,
        active: false,
        alert: false,
      });
    }
    if (result.logs[key]) continue;
    result.ids[key] = dose.id;
    if (dose.status === "taken") result.logs[key] = "Taken";
    if (dose.status === "skipped") result.logs[key] = "Skipped";
    if (dose.status === "missed") result.logs[key] = "Missed";
  }
  const lower = new Map(
    metrics.data
      .filter((r) => r.type === "bp_diastolic")
      .map((r) => [r.recorded_at, r.value]),
  );
  const upper = new Set(
    metrics.data
      .filter((r) => r.type === "bp_systolic")
      .map((r) => r.recorded_at),
  );
  for (const r of metrics.data.reverse()) {
    const kind = types.indexOf(r.type);
    if (kind < 0 || (kind === 6 && upper.has(r.recorded_at))) continue;
    const value =
      String(r.value) +
      (kind === 1 && lower.has(r.recorded_at)
        ? "/" + lower.get(r.recorded_at)
        : "");
    result.readings.push({ ...local(r.recorded_at), kind, value });
  }
  return result;
}

export async function recordDose(
  uid: string,
  med: Medication,
  day: string,
  existing: string | undefined,
  state?: string,
) {
  const db = createClient();
  const payload = {
    status: state?.toLowerCase() || "pending",
    actual_time: state === "Taken" ? new Date().toISOString() : null,
  };
  const query = existing
    ? db.from("dose_logs").update(payload).eq("user_id", uid).eq("id", existing)
    : db
        .from("dose_logs")
        .insert({
          ...payload,
          user_id: uid,
          medication_id: med.medicationId,
          scheduled_time: new Date(day + "T" + med.time).toISOString(),
        });
  const { data, error } = await query.select("id").single();
  if (error) throw error;
  return data.id;
}
export async function recordReading(uid: string, kind: number, value: string) {
  const recorded_at = new Date().toISOString();
  const rows = value
    .split("/")
    .map((v, i) => ({
      user_id: uid,
      type: i ? "bp_diastolic" : types[kind],
      unit: units[kind],
      value: Number(v),
      recorded_at,
    }));
  const { error } = await createClient().from("health_logs").insert(rows);
  if (error) throw error;
}

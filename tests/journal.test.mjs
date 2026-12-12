import test from "node:test";
import assert from "node:assert/strict";
import { doseHistory } from "../src/lib/journal.ts";

test("history retains the time in each account schedule ID", () => {
  const meds = ["09:00", "09:30"].map(time => ({
    id: "prescription@" + time, name: "Example", dose: "1", time,
  }));
  const logs = {
    "2026-12-12:prescription@09:00": "Taken",
    "2026-12-12:prescription@09:30": "Skipped",
  };
  assert.deepEqual(
    doseHistory({ meds, logs }).map(({day, time, detail}) => [day, time, detail]),
    [["2026-12-12", "09:00", "Taken"], ["2026-12-12", "09:30", "Skipped"]],
  );
});

test("a missing medication cannot break other history entries", () => {
  const meds = [{ id: "0", name: "Example", dose: "1", time: "08:00" }];
  const logs = { "2026-12-12:missing@08:30": "Missed", "2026-12-12:0": "Taken" };
  assert.equal(doseHistory({ meds, logs }).length, 1);
  assert.deepEqual(doseHistory({ meds: [], logs: {} }), []);
});

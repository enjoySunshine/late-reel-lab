import assert from "node:assert";
import {it, describe} from "vitest";
import {playbackTimeline, formatUtcClock, formatUtcLabel} from "d3-interpolate";

// Both ends are read in UTC.
const start = new Date(Date.UTC(2025, 3, 5, 21, 15, 0));  // 4月5日 21:15:00
const end = new Date(Date.UTC(2025, 3, 6, 2, 45, 0));     // 4月6日 02:45:00

function timeline() {
  return playbackTimeline(start, end);
}

describe("playbackTimeline(start, end)", () => {
  it("measures the full span as 330 minutes = 19800000 ms", () => {
    const t = timeline();
    assert.strictEqual(t.durationMs, 19800000);
    assert.strictEqual(t.durationMs, 330 * 60000);
    assert.strictEqual(+t.end - +t.start, t.durationMs);
  });

  it("spaces the stops 4950000 ms = 82.5 minutes apart, four steps covering the span", () => {
    const t = timeline();
    assert.strictEqual(t.stepMs, 4950000);
    assert.strictEqual(t.stepMs, 82.5 * 60000);
    assert.strictEqual(t.stepMs * 4, t.durationMs);
  });

  it("keeps five stops on the timeline at t = 0, .25, .5, .75, 1", () => {
    const t = timeline();
    assert.strictEqual(t.stops.length, 5);
    assert.deepStrictEqual(t.stops.map(s => s.t), [0, 0.25, 0.5, 0.75, 1]);
    assert.deepStrictEqual(t.stops.map(s => s.index), [0, 1, 2, 3, 4]);
    assert.deepStrictEqual(
      t.stops.map(s => s.offsetMs),
      [0, 4950000, 9900000, 14850000, 19800000]
    );
  });

  it("lands every stop on the correct UTC instant, flipping the date only at the middle", () => {
    const t = timeline();
    assert.strictEqual(t.stops[0].date.toISOString(), "2025-04-05T21:15:00.000Z");
    assert.strictEqual(t.stops[1].date.toISOString(), "2025-04-05T22:37:30.000Z");
    assert.strictEqual(t.stops[2].date.toISOString(), "2025-04-06T00:00:00.000Z");
    assert.strictEqual(t.stops[3].date.toISOString(), "2025-04-06T01:22:30.000Z");
    assert.strictEqual(t.stops[4].date.toISOString(), "2025-04-06T02:45:00.000Z");

    assert.strictEqual(t.stops[0].dateLabel, "4月5日");
    assert.strictEqual(t.stops[1].dateLabel, "4月5日");
    assert.strictEqual(t.stops[2].dateLabel, "4月6日"); // middle stop carries the flipped date
    assert.strictEqual(t.stops[3].dateLabel, "4月6日");
    assert.strictEqual(t.stops[4].dateLabel, "4月6日");
  });

  it("labels the middle stop as next-day midnight with all-zero clock fields", () => {
    const middle = timeline().stops[2];
    assert.strictEqual(middle.clock, "00:00:00");
    assert.strictEqual(middle.label, "4月6日 00:00:00");
  });

  it("writes two-digit hours everywhere, including the 02:45:00 endpoint", () => {
    const t = timeline();
    assert.deepStrictEqual(
      t.stops.map(s => s.clock),
      ["21:15:00", "22:37:30", "00:00:00", "01:22:30", "02:45:00"]
    );
    assert.deepStrictEqual(
      t.stops.map(s => s.label),
      [
        "4月5日 21:15:00",
        "4月5日 22:37:30",
        "4月6日 00:00:00",
        "4月6日 01:22:30",
        "4月6日 02:45:00"
      ]
    );
    assert.ok(!t.stops.some(s => /(^|\s)\d:/.test(s.label)), "no single-digit hour");
  });

  it("splits into two equal 165-minute halves on the midnight seam", () => {
    const t = timeline();
    const midnight = +t.stops[2].date;
    assert.strictEqual((midnight - +t.start) / 60000, 165);
    assert.strictEqual((+t.end - midnight) / 60000, 165);
    assert.strictEqual((midnight - +t.start) * 2, t.durationMs);
  });

  it("never produces the per-field clock-face interpolation labels", () => {
    const wrong = new Set(["16.25:22.5:00", "11.5:30:00", "6.75:37.5:00", "2:45:00"]);
    const t = timeline();
    for (const s of t.stops) {
      assert.ok(!wrong.has(s.clock), `clock must not be ${s.clock}`);
      assert.ok(!wrong.has(s.label.slice(s.label.indexOf(" ") + 1)));
    }
  });

  it("gives exact ends and midnight through at(t)", () => {
    const t = timeline();
    assert.strictEqual(+t.at(0), +start);
    assert.strictEqual(+t.at(1), +end);
    assert.strictEqual(t.at(0.5).toISOString(), "2025-04-06T00:00:00.000Z");
    assert.strictEqual(t.at(0.25).toISOString(), "2025-04-05T22:37:30.000Z");
    assert.strictEqual(t.at(0.75).toISOString(), "2025-04-06T01:22:30.000Z");
  });

  it("gives every stop its own Date instance, so earlier stops are not erased", () => {
    const t = timeline();
    t.stops[0].date.setTime(0); // drag to the first stop, then mutate it
    assert.strictEqual(t.stops[1].date.toISOString(), "2025-04-05T22:37:30.000Z");
    assert.strictEqual(t.stops[2].date.toISOString(), "2025-04-06T00:00:00.000Z");
    assert.strictEqual(t.stops[4].date.toISOString(), "2025-04-06T02:45:00.000Z");
  });
});

describe("formatUtcClock / formatUtcLabel", () => {
  it("zero-pads hours, minutes and seconds in UTC", () => {
    assert.strictEqual(formatUtcClock(new Date(Date.UTC(2025, 3, 6, 2, 45, 0))), "02:45:00");
    assert.strictEqual(formatUtcClock(new Date(Date.UTC(2025, 3, 6, 0, 0, 0))), "00:00:00");
    assert.strictEqual(formatUtcLabel(new Date(Date.UTC(2025, 3, 5, 21, 15, 0))), "4月5日 21:15:00");
  });
});

import interpolateDate from "./date.js";

export function pad2(value) {
  return value < 10 ? "0" + value : "" + value;
}

// All reads are UTC: the same instant must read 00:00:00 everywhere,
// and the hour is always two digits (02:45:00, never 2:45:00).
export function formatUtcClock(date) {
  return pad2(date.getUTCHours())
      + ":" + pad2(date.getUTCMinutes())
      + ":" + pad2(date.getUTCSeconds());
}

export function formatUtcDate(date) {
  return (date.getUTCMonth() + 1) + "月" + date.getUTCDate() + "日";
}

export function formatUtcLabel(date) {
  return formatUtcDate(date) + " " + formatUtcClock(date);
}

// Builds a playback timeline between two absolute instants (Date instances
// or millisecond timestamps). Interpolation runs on the millisecond values,
// so crossing midnight flips the calendar date instead of winding the
// hour/minute/second fields backward independently.
//
// All stops are kept up front; dragging to a later stop never erases an
// earlier one. Each stop carries its own Date copy and preformatted labels.
export default function playbackTimeline(start, end, count) {
  var a = +new Date(start),
      b = +new Date(end),
      n = count == null ? 5 : +count,
      durationMs = b - a,
      stepMs = n > 1 ? durationMs / (n - 1) : 0,
      interpolate = interpolateDate(new Date(a), new Date(b)),
      stops = new Array(n);

  for (var i = 0; i < n; ++i) {
    var t = n > 1 ? i / (n - 1) : 0,
        instant = interpolate(t);
    stops[i] = {
      index: i,
      t: t,
      offsetMs: i * stepMs,
      date: new Date(+instant),
      dateLabel: formatUtcDate(instant),
      clock: formatUtcClock(instant),
      label: formatUtcLabel(instant)
    };
  }

  return {
    start: new Date(a),
    end: new Date(b),
    durationMs: durationMs,
    stepMs: stepMs,
    stops: stops,
    at: function(t) {
      return new Date(a + durationMs * t);
    }
  };
}

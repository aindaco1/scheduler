import {
  classifyLocalTime,
  getTimeZoneParts,
} from "@dustwave/worker-core/date-time";
import { isSupportedTimeZone } from "@dustwave/worker-core/timezones";

// Classify the wall time itself. The other occurrence may already be busy.
export function repeatedOffset(value: number | string, zone: string) {
  const date = new Date(value);
  if (!isSupportedTimeZone(zone)) {
    zone = new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions()
      .timeZone;
    if (!isSupportedTimeZone(zone)) return "";
  }
  const p = getTimeZoneParts(date, zone);
  const two = (n: number) => String(n).padStart(2, "0");
  const local = classifyLocalTime(
    `${p.year}-${two(p.month)}-${two(p.day)}`,
    `${two(p.hour)}:${two(p.minute)}`,
    zone,
  );
  if (local.kind !== "repeated") return "";
  const offset = new Intl.DateTimeFormat("en", {
    timeZone: zone,
    timeZoneName: "longOffset",
  })
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName")!.value;
  return " " + offset.replace("GMT", "UTC");
}

export function meetingDate(
  value: number | string,
  zone: string,
  locale: string,
  suffix = repeatedOffset(value, zone),
) {
  return (
    new Intl.DateTimeFormat(locale, {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: zone,
    }).format(new Date(value)) + suffix
  );
}

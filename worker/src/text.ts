import type { Locale } from "./model";

export function changePolicy(hours: number, locale: Locale): string {
  if (locale === "es")
    return hours === 0
      ? "Puedes cancelar o reprogramar antes de que comience la reunión."
      : `El plazo para cancelar o reprogramar termina ${hours} ${hours === 1 ? "hora" : "horas"} antes de la reunión.`;
  return hours === 0
    ? "You can cancel or reschedule before the meeting starts."
    : `The deadline to cancel or reschedule is ${hours} ${hours === 1 ? "hour" : "hours"} before the meeting.`;
}

export const escapeHtml = (value: unknown): string =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export const localizedText = (
  value: { en: string; es: string } | undefined,
  locale: "en" | "es",
) => value?.[locale] || value?.en || value?.es || "";

// Postal addresses are shared across languages. Keep the localized wire shape
// for older dashboards and prefer a nonempty legacy address without data loss.
export const streetAddress = (value: { en: string; es: string }): string =>
  value.en.trim() || value.es.trim();

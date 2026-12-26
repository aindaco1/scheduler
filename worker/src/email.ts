import { meetingDate } from "./time-label";
import { changePolicy, escapeHtml as escape } from "./text";
import { arrivalHeading } from "./booking-location";
import { safeHttps } from "./branding";
import { fetchProvider } from "./provider-fetch";
import {
  ResendApiError,
  classifyResendFailure,
} from "@dustwave/worker-core/resend";
import { type Booking, type Settings } from "./model";

export interface Email {
  to: string;
  reply_to?: string;
  headers?: Record<string, string>;
  subject: string;
  text: string;
  html: string;
}

type Part = Pick<Email, "text" | "html">;

function emailLayout(
  locale: Booking["locale"],
  brandName: string | undefined,
  title: string,
  preview: string,
  parts: Part[],
): Part {
  const name = brandName?.trim();
  const brand = name && name.toLowerCase() !== "scheduler" ? name : "";
  const identity = brand ? brand + " · Scheduler" : "Scheduler";
  return {
    text: [identity, title, ...parts.map((part) => part.text)]
      .filter(Boolean)
      .join("\n\n"),
    html: `<!doctype html><html lang="${locale}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><title>${escape(title)}</title>
<style>
@media (prefers-color-scheme:dark){
  body{background:#111!important}
  main{background:#1c1c1c!important;color:#f7f4ee!important;border-color:#45473f!important}
  .identity{border-color:#45473f!important}
  .action{background:#f7f4ee!important;color:#101215!important}
}
</style></head>
<body style="margin:0;padding:24px 12px;background:#f5f5f2">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escape(preview)}</div>
<main style="display:block;max-width:512px;margin:auto;padding:24px;background:#fff;color:#252930;border:1px solid #d2d7df;border-radius:12px;overflow-wrap:anywhere;word-break:break-word;font:16px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif">
<div class="identity" style="padding-bottom:14px;border-bottom:1px solid #d2d7df">${brand ? `<strong style="font-size:20px">${escape(brand)}</strong> · ` : ""}Scheduler</div>
<h1 style="margin:18px 0 10px;font-size:26px;line-height:1.2">${escape(title)}</h1>
${parts.map((part) => part.html).join("\n")}
</main></body></html>`,
  };
}

function paragraph(text: string, lang?: Booking["locale"]): Part {
  return {
    text,
    html: text
      ? `<p${lang ? ` lang="${lang}"` : ""} style="margin:10px 0 0">${escape(text).replace(/\r\n?|\n/g, "<br>")}</p>`
      : "",
  };
}

function section(label: string, value: string): Part {
  if (!value) return paragraph("");
  return {
    text: `${label}:\n${value}`,
    html: `<h2 style="margin:18px 0 0;font-size:18px">${escape(label)}</h2>${paragraph(value).html}`,
  };
}

function action(label: string, url: string, spanishLabel?: string): Part {
  return {
    text: `${label}${spanishLabel ? ` / ${spanishLabel}` : ""}:\n${url}`,
    html: `<p style="margin:20px 0 0"><a class="action" href="${escape(url)}" style="display:inline-block;background:#101215;color:white;font-weight:600;padding:12px 18px;border-radius:8px;text-decoration:none">${escape(label)}${spanishLabel ? ` / <span lang="es">${escape(spanishLabel)}</span>` : ""}</a></p>`,
  };
}

function meeting(booking: Booking, zone: string): Part {
  const date = meetingDate(booking.start, zone, booking.locale);
  const duration = (booking.end - booking.start) / 60_000;
  return {
    text: `${booking.typeName}\n${date} (${zone}) · ${duration} min`,
    html: `<h2 style="margin:18px 0 4px;font-size:18px">${escape(booking.typeName)}</h2><div>${escape(date)}<br>${escape(zone)} · ${duration} min</div>`,
  };
}

function destination(booking: Booking): Part {
  if (booking.mode === "in-person") return paragraph(booking.location);
  // Only provider joining URLs become links. The private details action remains
  // available for a missing or unfamiliar provider destination.
  const href = safeHttps(booking.joinUrl);
  if (!href) return paragraph("");
  const { hostname, username, password, port, pathname } = new URL(href);
  const meet = booking.mode === "meet";
  const supported = meet
    ? hostname === "meet.google.com" && /^\/[a-z0-9-]+\/?$/i.test(pathname)
    : /(^|\.)(zoom\.us|zoom\.com|zoomgov\.com)$/.test(hostname) &&
      /^\/(j|my|w)\/[\w.-]+\/?$/.test(pathname);
  if (!supported || username || password || port) return paragraph("");
  const label =
    (booking.locale === "es" ? "Unirse por " : "Join via ") +
    (meet ? "Google Meet" : "Zoom");
  return {
    text: `${label}: ${href}`,
    html: `<p style="margin:10px 0 0"><a href="${escape(href)}" style="color:inherit;font-weight:600;text-decoration:underline">${label}</a></p>`,
  };
}

export function adminBookingEmail(
  booking: Booking,
  settings: Settings,
  origin: string,
  adminEmail: string,
): Email {
  const es = booking.locale === "es";
  const title = es ? "Nueva reserva confirmada" : "New booking confirmed";
  const guest = es ? "Invitado" : "Guest";
  const emailLabel = es ? "Correo electrónico" : "Email";
  const dashboard = origin + (es ? "/es" : "") + "/admin/";
  return {
    to: adminEmail,
    reply_to: booking.email,
    subject: title + " · " + settings.name,
    ...emailLayout(
      booking.locale,
      settings.brand.name,
      title,
      es
        ? "Consulta los detalles en el panel."
        : "See the booking details in your dashboard.",
      [
        paragraph(`${guest}: ${booking.name}\n${emailLabel}: ${booking.email}`),
        meeting(booking, settings.timezone),
        destination(booking),
        section(
          es ? "Mensaje del invitado" : "Guest note",
          booking.topic.trim(),
        ),
        action(es ? "Abrir panel" : "Open dashboard", dashboard),
      ],
    ),
  };
}

export function bookingEmail(
  booking: Booking,
  settings: Settings,
  origin: string,
  token: string,
  kind: "confirmed" | "cancelled" | "rescheduled" | "reminder",
): Email {
  const es = booking.locale === "es";
  const titles = {
    confirmed: es ? "Tu reunión está confirmada" : "Your meeting is confirmed",
    cancelled: es
      ? "Tu reunión se ha cancelado"
      : "Your meeting has been cancelled",
    rescheduled: es
      ? "Tu reunión se ha reprogramado"
      : "Your meeting has been rescheduled",
    reminder: es ? "Recordatorio de tu reunión" : "Your meeting reminder",
  };
  const cancelled = kind === "cancelled";
  const context = es
    ? `Información de tu reserva con ${settings.name} en ${new URL(origin).hostname}.`
    : `Details for your booking with ${settings.name} at ${new URL(origin).hostname}.`;
  const parts = [paragraph(context), meeting(booking, booking.timezone)];
  if (!cancelled)
    parts.push(
      destination(booking),
      section(
        arrivalHeading(booking.locale),
        booking.locationInstructions?.trim() || "",
      ),
    );
  if (cancelled || kind === "rescheduled")
    parts.push(
      section(
        (es ? "Mensaje de " : "Message from ") + settings.name,
        booking.changeMessage?.trim() || "",
      ),
    );
  if (cancelled) {
    parts.push(
      paragraph(
        es
          ? "Esta reserva está cancelada. No tienes que hacer nada más."
          : "This booking is cancelled. No further action is needed.",
      ),
    );
  } else {
    const manage =
      origin +
      (es ? "/es" : "") +
      "/manage/#id=" +
      booking.id +
      "&token=" +
      encodeURIComponent(token);
    parts.push(
      action(es ? "Gestionar reunión" : "Manage booking", manage),
      paragraph(changePolicy(settings.cancelHours, booking.locale)),
    );
  }
  return {
    to: booking.email,
    subject: titles[kind] + " · " + settings.name,
    ...emailLayout(
      booking.locale,
      settings.brand.name,
      titles[kind],
      cancelled
        ? es
          ? "No tienes que hacer nada más."
          : "No further action is needed."
        : es
          ? "Consulta la hora y los detalles de tu reunión."
          : "Check your meeting time and details.",
      parts,
    ),
  };
}

export function loginEmail(
  email: string,
  url: string,
  brandName?: string,
): Email {
  const en =
    "This link expires in 15 minutes and can be used once. If you didn’t request it, ignore this email.";
  const es =
    "Este enlace vence en 15 minutos y solo puede usarse una vez. Si no lo solicitaste, ignora este correo.";
  return {
    to: email,
    subject: "Sign in to Scheduler · Iniciar sesión",
    ...emailLayout(
      "en",
      brandName,
      "Sign in to Scheduler",
      "One-time link · Enlace de un solo uso",
      [
        paragraph(en),
        paragraph(es, "es"),
        action("Sign in", url, "Iniciar sesión"),
      ],
    ),
  };
}

export async function sendEmail(
  email: Email,
  key: string,
  from: string,
  idempotencyKey: string,
) {
  const response = await fetchProvider(
    "https://api.resend.com/emails",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        from,
        to: [email.to],
        subject: email.subject,
        text: email.text,
        html: email.html,
        ...(email.reply_to ? { reply_to: email.reply_to } : {}),
        ...(email.headers ? { headers: email.headers } : {}),
      }),
    },
    15_000,
  );
  if (!response.ok)
    throw new ResendApiError("Email delivery failed", {
      ...classifyResendFailure(response.status, {
        retryAfter: response.headers.get("Retry-After"),
      }),
    });
}

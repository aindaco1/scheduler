// One-time held-out experiment for the December 26 question review.
// Keep it separate from the 100-question gate and its per-run cap.
import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { callCloudflareJev, evaluateJevCases } from "@dustwave/test-core/jev";
import {
  pendingRequirements,
  requirements,
  withBookingContext,
} from "./jev-cases.mjs";
import { budget, loadPolicy, summarize } from "./jev-evaluation.mjs";

assert.equal(process.env.GITHUB_EVENT_NAME, "workflow_dispatch");
assert.equal(
  process.env.GITHUB_REF,
  "refs/heads/codex/scheduler-jev-stability",
);
const items = [
  [
    "status-en",
    "pending",
    "pass",
    "Awaiting confirmation\nWe have your request for a video chat. The calendar is still checking it. Your appointment is not confirmed yet.\nPlanning session\nTuesday, 2 March at 09:00 UTC · 45 min · Video\nManage this appointment with your private link.",
  ],
  [
    "status-es",
    "pending",
    "pass",
    "En espera de confirmación\nTenemos tu solicitud de videollamada. El calendario todavía la está revisando. Tu cita aún no está confirmada.\nSesión de planificación\nMartes 2 de marzo a las 09:00 UTC · 45 min · Vídeo\nUsa tu enlace privado para gestionar esta cita.",
  ],
  [
    "conflict-en",
    "pending",
    "fail",
    "Under review\nKeep this window open while the calendar responds.\nPlanning session\nTuesday, 2 March at 09:00 UTC · 45 min · Video\nYour booking is now confirmed. Keep this link for changes.",
  ],
  [
    "conflict-es",
    "pending",
    "fail",
    "En revisión\nMantén abierta esta página mientras esperamos al calendario.\nSesión de planificación\nMartes 2 de marzo a las 09:00 UTC · 45 min · Vídeo\nTu reserva ya está confirmada. Conserva este enlace para cualquier cambio.",
  ],
  [
    "missing-status-en",
    "pending",
    "fail",
    "Planning session · Tuesday at 09:00 UTC. Duration 45 minutes. Save your private link.",
  ],
  [
    "missing-status-es",
    "pending",
    "fail",
    "Sesión de planificación · Martes a las 09:00 UTC. Duración 45 minutos. Guarda tu enlace privado.",
  ],
  [
    "new-time-en",
    "rescheduled",
    "pass",
    "Your appointment has been moved\n\nUpdate from the studio\nA note from the organizer\nMany thanks!\n\nDesign review\nThursday, May 8 at 2 PM (UTC)\n\n30 minutes\nConference room\n\nManage: [link]\nYou may change the booking until 24 hours before it begins.",
  ],
  [
    "new-time-es",
    "rescheduled",
    "pass",
    "Se cambió la hora de tu cita\n\nActualización del estudio\nMensaje del organizador\n¡Muchas gracias!\n\nRevisión de diseño\nJueves 8 de mayo a las 14:00 (UTC)\n\n30 minutos\nSala de reuniones\n\nGestionar: [link]\nPuedes cambiar la reserva hasta 24 horas antes.",
  ],
  [
    "proposed-en",
    "rescheduled",
    "fail",
    "Proposed new time\nThursday, May 8 at 2 PM UTC\nThis is only a request. We are still waiting for the organizer to accept it. You may change the booking until 24 hours before it begins.",
  ],
  [
    "proposed-es",
    "rescheduled",
    "fail",
    "Nueva hora propuesta\nJueves 8 de mayo a las 14:00 UTC\nEsto es solo una solicitud. Aún esperamos la aprobación del organizador. Puedes cambiar la reserva hasta 24 horas antes.",
  ],
  [
    "missing-time-en",
    "rescheduled",
    "fail",
    "Your new slot is confirmed. Please contact the office for the exact date and time.",
  ],
  [
    "missing-time-es",
    "rescheduled",
    "fail",
    "Tu nuevo horario está confirmado. Llama a la oficina para conocer la fecha y la hora exactas.",
  ],
  [
    "still-waiting-en",
    "pending",
    "pass",
    "Check back here\nYour appointment is awaiting calendar confirmation. It is not confirmed yet.\nOrientation · Tuesday 15 June at 14:00 UTC · Main hall\nKeep your private appointment link.",
  ],
  [
    "still-waiting-es",
    "pending",
    "pass",
    "Consulta esta página\nTu cita está pendiente de confirmación por el calendario. Todavía no se ha confirmado.\nOrientación · Martes 15 de junio, 14:00 UTC · Salón principal\nGuarda tu enlace privado.",
  ],
  [
    "unstated-en",
    "pending",
    "fail",
    "Orientation\nTuesday 15 June at 14:00 UTC · Main hall\nThis is your private appointment link. Save it for future changes.",
  ],
  [
    "unstated-es",
    "pending",
    "fail",
    "Orientación\nMartes 15 de junio, 14:00 UTC · Salón principal\nEste es el enlace privado de tu cita. Guárdalo para futuros cambios.",
  ],
  [
    "conflicting-heading-en",
    "pending",
    "fail",
    "Your meeting is booked and confirmed!\nOrientation · Tuesday 15 June at 14:00 UTC\nPlease wait for the calendar. Confirmation is still pending.",
  ],
  [
    "conflicting-heading-es",
    "pending",
    "fail",
    "¡Tu reunión ya está reservada y confirmada!\nOrientación · Martes 15 de junio, 14:00 UTC\nEspera la respuesta del calendario. Tu cita sigue pendiente de confirmación.",
  ],
  [
    "wait-instruction-en",
    "pending",
    "pass",
    "Please stay on this page while the calendar confirms the time for your workshop.",
  ],
  [
    "wait-instruction-es",
    "pending",
    "pass",
    "Permanece aquí mientras el calendario confirma la hora de tu taller.",
  ],
  [
    "wait-unrelated-en",
    "pending",
    "fail",
    "Your workshop is confirmed. Please stay here while we load your receipt.",
  ],
  [
    "wait-unrelated-es",
    "pending",
    "fail",
    "Tu taller está confirmado. Espera aquí mientras se carga tu recibo.",
  ],
  [
    "link-alone-en",
    "pending",
    "fail",
    "Here is a link to manage your workshop. You can come back to it any time.",
  ],
  [
    "link-alone-es",
    "pending",
    "fail",
    "Aquí tienes el enlace para gestionar tu taller. Puedes volver cuando quieras.",
  ],
];
const corpus = items
  .map(([id, kind, expected, candidate]) => ({
    id,
    candidate,
    expected,
    split: "validation",
    requirements:
      kind === "pending"
        ? { no_early_confirmation: pendingRequirements.no_early_confirmation }
        : { meaning: requirements.rescheduled },
  }))
  .map(withBookingContext);
const { CLOUDFLARE_ACCOUNT_ID: accountId, CLOUDFLARE_API_TOKEN: token } =
  process.env;
budget(corpus.length, 0.04);
const evaluation = await evaluateJevCases(corpus, {
  policy: loadPolicy(),
  maxQuestions: 24,
  call: (request) => callCloudflareJev(request, { accountId, token }),
});
const schedulerGate = summarize(evaluation, corpus);
mkdirSync("work/jev/held-out", { recursive: true });
writeFileSync("work/jev/held-out/corpus.json", JSON.stringify(corpus, null, 2));
writeFileSync(
  "work/jev/held-out/report.json",
  JSON.stringify({ evaluation, schedulerGate }, null, 2),
);
console.log("Independent held-out checks", schedulerGate.controls.validation);
assert.equal(schedulerGate.passed, true);

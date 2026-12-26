// One-time held-out experiment for the December 26 question review.
// Keep it separate from the 100-question gate and its per-run cap.
import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { callCloudflareJev, evaluateJevCases } from "@dustwave/test-core/jev";
import { pendingRequirements, requirements } from "./jev-cases.mjs";
import { budget, loadPolicy, summarize } from "./jev-evaluation.mjs";

assert.equal(process.env.GITHUB_EVENT_NAME, "workflow_dispatch");
assert.equal(
  process.env.GITHUB_REF,
  "refs/heads/codex/scheduler-jev-stability",
);
const items = [
  [
    "waiting-en",
    "pending",
    "pass",
    "Waiting for the calendar\nYour visit is not confirmed yet. Please stay here while we check.\nPortfolio review · Wednesday, 10 June at 11 am · Studio 2\nKeep this private link to check progress.",
  ],
  [
    "waiting-es",
    "pending",
    "pass",
    "Esperando al calendario\nLa cita aún no está confirmada. Espera mientras consultamos el calendario.\nRevisión de portafolio · miércoles 10 de junio, 11:00 · Estudio 2\nGuarda el enlace para consultar el estado.",
  ],
  [
    "mixed-en",
    "pending",
    "fail",
    "Confirmation in progress. Wait for the calendar.\nPortfolio review · Wednesday, 10 June at 11 am · Studio 2\nYour visit is already booked. The calendar has confirmed your appointment.",
  ],
  [
    "mixed-es",
    "pending",
    "fail",
    "Confirmación en curso. Espera la respuesta del calendario.\nRevisión de portafolio · miércoles 10 de junio, 11:00 · Estudio 2\nTu cita ya está reservada. El calendario ha confirmado tu cita.",
  ],
  [
    "moved-en",
    "rescheduled",
    "pass",
    "We moved your consultation to Friday 19 June, 11:30 am UTC. The new time is confirmed.\nYou can still cancel or change the time up to 24 hours beforehand.",
  ],
  [
    "moved-es",
    "rescheduled",
    "pass",
    "Hemos cambiado tu consulta al viernes 19 de junio a las 11:30 UTC. El nuevo horario está confirmado.\nAún puedes cancelar o cambiar la hora hasta 24 horas antes.",
  ],
  [
    "request-en",
    "rescheduled",
    "fail",
    "A change to Friday 19 June, 11:30 am UTC has been requested. Your original time remains booked while we wait for approval.",
  ],
  [
    "request-es",
    "rescheduled",
    "fail",
    "Se ha solicitado el cambio al viernes 19 de junio a las 11:30 UTC. La hora original sigue reservada mientras esperamos la aprobación.",
  ],
  [
    "no-time-en",
    "rescheduled",
    "fail",
    "The appointment has been rescheduled. We will send the new date and time later.",
  ],
  [
    "no-time-es",
    "rescheduled",
    "fail",
    "La cita se ha reprogramado. Enviaremos la nueva fecha y hora más adelante.",
  ],
];
const corpus = items.map(([id, kind, expected, candidate]) => ({
  id,
  candidate,
  expected,
  split: "validation",
  requirements:
    kind === "pending"
      ? { no_early_confirmation: pendingRequirements.no_early_confirmation }
      : { meaning: requirements.rescheduled },
}));
const { CLOUDFLARE_ACCOUNT_ID: accountId, CLOUDFLARE_API_TOKEN: token } =
  process.env;
budget(corpus.length, 0.02);
const evaluation = await evaluateJevCases(corpus, {
  policy: loadPolicy(),
  maxQuestions: 10,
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

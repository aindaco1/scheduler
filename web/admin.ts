import { imageDimensions } from "@dustwave/media-core/image-dimensions";
import { hasEnded, PAST_MEETING_DAYS } from "../worker/src/booking-history";
import { LazySlotPicker } from "./lazy-slots";
import { streetAddress } from "../worker/src/text";
import { meetingUrl } from "../worker/src/meeting-links";
import { defaultMeetingGap } from "../worker/src/gap-policy";
import { Temporal } from "@js-temporal/polyfill";
import "@dustwave/admin-shell/field-help-browser";
import { mountAccessibleTabs } from "@dustwave/admin-shell/tabs";
import { setDirtyButtonState } from "@dustwave/admin-shell/dirty-controls";
import { mountUnsavedChangesGuard } from "@dustwave/admin-shell/unsaved-changes";
import type {
  Settings,
  Weekly,
  CalendarChoice,
  MailIssue,
} from "../worker/src/model";
import { mergeSettings } from "./settings-merge";
import {
  LOGO_MAX_BYTES,
  LOGO_MAX_DIMENSION,
  LOGO_RECOMMENDED_DIMENSION,
  LOGO_TYPES,
} from "../worker/src/logo-policy";
import {
  api,
  app,
  t,
  esc,
  local,
  $,
  $$,
  initShell,
  setBusy,
  mountTurnstile,
  showError,
  errorText,
  prefix,
  bookingPath,
  timezoneOptions,
  currentZone,
  dateLabel,
  statusLabel,
  modeLabel,
  confirmAction,
  moveRequest,
  safeHttps,
  applyBrand,
  syncLanguageLink,
  type Config,
  type PublicBooking,
} from "./common";

interface Connections {
  google: { connected: boolean; email?: string };
  icloud: { connected: boolean };
  zoom: { connected: boolean };
  calendars: CalendarChoice[];
  ready: boolean;
  issues: string[];
  revision?: number;
  lastVerified?: number | null;
  checkStale?: boolean;
  heldMail?: number;
  mailIssues?: MailIssue[];
}
let settings: Settings;
let baseline = "";
let revision = 0;
let connections: Connections;
let bookings: PublicBooking[] = [];
let config: Config;
let saving = false;
let logoUploading = false;
let logoPreview: { url: string; data: string } | undefined;
let selectedTab: string | undefined;
let tabs: ReturnType<typeof mountAccessibleTabs>;
let token = "";
let challenge: { reset: () => void; remove: () => void } | undefined;
initShell();
const guard = mountUnsavedChangesGuard({
  hasUnsavedChanges: () => logoUploading || hasPendingSettings(),
});
const days = [
  t("Sunday", "Domingo"),
  t("Monday", "Lunes"),
  t("Tuesday", "Martes"),
  t("Wednesday", "Miércoles"),
  t("Thursday", "Jueves"),
  t("Friday", "Viernes"),
  t("Saturday", "Sábado"),
];
function get(path: string): unknown {
  return path.split(".").reduce((obj: any, key) => obj?.[key], settings);
}
function put(path: string, value: unknown) {
  const keys = path.split(".");
  const last = keys.pop()!;
  const target = keys.reduce((obj: any, key) => obj[key], settings);
  target[last] = value;
}
function field(
  path: string,
  label: string,
  options: {
    help?: string;
    required?: boolean;
    value?: string;
  } = {},
) {
  return `<label class="field">${esc(label)}<input data-setting="${esc(path)}" value="${esc(options.value ?? get(path))}" ${options.required ? "required" : ""}>${options.help ? `<small>${esc(options.help)}</small>` : ""}</label>`;
}
declare global {
  interface Window {
    DustWaveAdminShellFieldHelp: {
      mount(
        doc: Document,
      ): (options: {
        text: string;
        label: string;
        control: Element;
      }) => HTMLElement;
    };
  }
}
const fieldHelp = window.DustWaveAdminShellFieldHelp.mount(document);
function quantityUnit(unit: string, value: unknown) {
  if (value !== 1) return unit;
  if (unit === t("days", "días")) return t("day", "día");
  if (unit === t("hours", "horas")) return t("hour", "hora");
  return unit;
}
function quantity(
  path: string,
  label: string,
  unit: string,
  min: number,
  max: number,
  help = "",
  value = get(path),
) {
  const id = "setting-" + path;
  return `<div class="field quantity"><div class="field-heading"><label for="${id}">${esc(label)}<span class="sr-only"> (${esc(unit)})</span></label>${help ? `<span data-help="${esc(help)}"></span>` : ""}</div>
  <div class="with-unit"><input id="${id}" data-setting="${path}" type="number" value="${esc(value)}" required min="${min}" max="${max}" step="1" data-unit="${esc(unit)}"><span aria-hidden="true">${esc(quantityUnit(unit, value))}</span></div></div>`;
}
function mountHelp() {
  for (const hint of $$("[data-help]", app)) {
    const group = hint.closest(".field")!;
    hint.append(
      fieldHelp({
        text: hint.dataset.help!,
        label: t("About", "Acerca de") + " " + $("label", group).textContent,
        control: $("input,select", group),
      }),
    );
  }
}
function check(path: string, label: string) {
  return `<label class="check"><input type="checkbox" data-setting="${esc(path)}" ${get(path) ? "checked" : ""}><span>${esc(label)}</span></label>`;
}
function activeToggle(path: string, describedBy: string) {
  return `<label class="active-toggle"><span>${t("Active", "Activo")}</span><input class="sr-only" type="checkbox" role="switch" data-setting="${esc(path)}" aria-describedby="${esc(describedBy)}" ${get(path) ? "checked" : ""}><span class="switch-track" aria-hidden="true"></span></label>`;
}
function bilingual(path: string, label: string, long = false) {
  return `<div class="form-grid bilingual-fields ${settings.spanishEnabled ? "" : "single-language"}">${(["en", "es"] as const).map((lang) => `<label class="field" data-content-language="${lang}" ${lang === "es" && !settings.spanishEnabled ? "hidden" : ""}>${esc(label)} · ${lang === "en" ? "English" : "Español"}${long ? `<textarea data-setting="${path}.${lang}" maxlength="2000">${esc(get(path + "." + lang))}</textarea>` : `<input data-setting="${path}.${lang}" maxlength="2000" value="${esc(get(path + "." + lang))}">`}</label>`).join("")}</div>`;
}
function timeRange(path: string, row: Weekly, compact = false) {
  const from = t("From", "Desde"),
    until = t("Until", "Hasta");
  const time = (key: "start" | "end", label: string) =>
    `<label class="field"><span class="${compact ? "sr-only" : ""}">${label}</span><input type="time" required data-setting="${path}.${key}" ${key === "end" ? "data-end-of-day" : ""} value="${esc(row[key] === "24:00" ? "00:00" : row[key])}"></label>`;
  return time("start", from) + (compact ? "–" : "") + time("end", until);
}
function hours(path: string, rows: Weekly[], label: string) {
  return `<div class="rows" role="group" aria-label="${esc(label)}">${rows.map((row, index) => `<div class="hours-row"><label class="field">${t("Day", "Día")}<select data-setting="${path}.${index}.day" data-number>${days.map((day, i) => `<option value="${i}" ${row.day === i ? "selected" : ""}>${day}</option>`).join("")}</select></label>${timeRange(`${path}.${index}`, row)}<button class="button" type="button" data-remove="${path}" data-index="${index}" aria-label="${t("Remove hours", "Eliminar horario")} ${index + 1}">×</button></div>`).join("")}</div><button class="button" type="button" data-add-hours="${path}">+ ${t("Add time range", "Añadir franja horaria")}</button>`;
}
function localInput(instant: string | number, zone = currentZone()) {
  return Temporal.Instant.fromEpochMilliseconds(new Date(instant).getTime())
    .toZonedDateTimeISO(zone)
    .toPlainDateTime()
    .toString({ smallestUnit: "minute" });
}
function hasPendingSettings() {
  // An invalid wall time has no instant to put in settings yet.
  return (
    Boolean(settings) &&
    (JSON.stringify(settings) !== baseline ||
      Boolean(app.querySelector("[data-datetime]:invalid")))
  );
}
function dirty() {
  const changed = hasPendingSettings();
  const saveBar = $(".save-bar", app);
  saveBar.hidden = selectedTab === "bookings" && !changed;
  saveBar.classList.toggle("save-bar-inline", selectedTab === "bookings");
  saveBar.classList.toggle(
    "has-pending-changes",
    changed || saving || logoUploading,
  );
  setDirtyButtonState(
    $("[data-save]", app),
    changed,
    t("All changes saved", "Cambios guardados"),
    t("Save changes", "Guardar cambios"),
    { forceDisabled: saving || logoUploading },
  );
  $$<HTMLInputElement | HTMLButtonElement>(
    "[data-logo-file], [data-remove-logo]",
    app,
  ).forEach((input) => (input.disabled = saving || logoUploading));
  syncShareButtons();
  $("[data-save-state]", app).textContent = changed
    ? t("You have unsaved changes.", "Tienes cambios sin guardar.")
    : t("Your schedule is up to date.", "Tu agenda está al día.");
}
function render() {
  // Preserve disclosure state during local edits and saves, never in storage.
  const folds = new Map(
    $$<HTMLDetailsElement>("details[id]", app).map((d) => [d.id, d.open]),
  );

  const labels = {
    bookings: t("Bookings", "Reservas"),
    availability: t("Availability", "Disponibilidad"),
    types: t("Meeting types", "Tipos de reunión"),
    settings: t("Settings", "Configuración"),
  };
  app.innerHTML = `<div class="admin-hero between"><div><h1>${t("Your schedule", "Tu agenda")}</h1><span class="status-pill ${settings.enabled ? "good" : ""}">${settings.enabled ? t("Bookings open", "Reservas abiertas") : t("Bookings paused", "Reservas en pausa")}</span></div><div class="cluster"><a class="button" href="${bookingPath}" target="_blank" rel="noopener">${t("View booking page", "Ver página de reservas")} ↗</a><button class="button" type="button" data-logout>${t("Sign out", "Cerrar sesión")}</button></div></div><div data-global-error></div><div id="admin-tabs"><div class="admin-tabs" role="tablist" aria-label="${t("Dashboard sections", "Secciones del panel")}">${Object.entries(
    labels,
  )
    .map(
      ([key, label]) =>
        `<button type="button" role="tab" id="tab-${key}" aria-controls="panel-${key}" data-tab="${key}" aria-selected="false" tabindex="-1">${label}</button>`,
    )
    .join("")}</div>${Object.keys(labels)
    .map(
      (key) =>
        `<section role="tabpanel" tabindex="0" id="panel-${key}" aria-labelledby="tab-${key}" hidden></section>`,
    )
    .join(
      "",
    )}</div><div class="save-bar"><span class="save-state" data-save-state></span><button type="button" class="button primary" data-save>${t("Save changes", "Guardar cambios")}</button></div>`;
  $("[data-logout]", app).addEventListener("click", () => void logout());
  $("[data-save]", app).addEventListener("click", () => void save());
  renderBookings();
  renderAvailability();
  renderTypes();
  renderSettings();
  for (const fold of $$<HTMLDetailsElement>("details[id]", app))
    fold.open = folds.get(fold.id) ?? fold.open;
  mountHelp();
  updateSummaries();
  tabs = mountAccessibleTabs($("#admin-tabs", app), {
    initialTab: selectedTab,
    storageKey: "scheduler:admin-tab",
    storage: {
      getItem(key) {
        try {
          return sessionStorage.getItem(key);
        } catch {
          return null;
        }
      },
      setItem(key, value) {
        try {
          sessionStorage.setItem(key, value);
        } catch {
          // Tab navigation still works when browser storage is unavailable.
        }
      },
    },
    onSelect: (name: string) => {
      const returningToBookings =
        name === "bookings" &&
        selectedTab !== undefined &&
        selectedTab !== name;
      selectedTab = name;
      dirty();
      if (returningToBookings) void refreshBookings();
    },
  });
  // Handle each edit once. A blur/change event can otherwise replay an old
  // gap value while switching meeting mode rebuilds the gap field.
  app.oninput = onSetting;
  bindCollections();
  dirty();
  setBusy(false);
}
function onSetting(event: Event) {
  const el = event.target as
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  if (!el.dataset.setting || el.hasAttribute("data-datetime")) return;
  let value: unknown =
    el instanceof HTMLInputElement && el.type === "checkbox"
      ? el.checked
      : el.value;
  if (
    el.dataset.number !== undefined ||
    (el instanceof HTMLInputElement && el.type === "number")
  )
    value = Number(el.value);
  if (el.dataset.unit)
    el.nextElementSibling!.textContent = quantityUnit(el.dataset.unit, value);
  // A time picker represents midnight as 00:00; an end belongs to the selected day's end.
  if (el.dataset.endOfDay !== undefined && value === "00:00") value = "24:00";
  const gapField = el.dataset.setting.match(/^types\.(\d+)\.gap$/);
  if (
    gapField &&
    value ===
      defaultMeetingGap(settings, settings.types[Number(gapField[1])].mode)
  )
    value = null;
  if (/^locations\.\d+\.address$/.test(el.dataset.setting))
    value = { en: el.value, es: el.value };
  put(el.dataset.setting, value);
  if (
    /^(types|locations|defaultGaps|reminderHours|blockUsFederalHolidays)/.test(
      el.dataset.setting,
    )
  )
    updateSummaries();
  if (el.dataset.setting === "spanishEnabled") syncContentLanguages();
  if (
    el.dataset.setting.startsWith("defaultGaps.") ||
    /^types\.\d+\.mode$/.test(el.dataset.setting)
  )
    syncGapEditors();
  if (el.dataset.setting.startsWith("reminderHours.")) validateReminderFields();
  if (el.dataset.setting === "timezone") {
    rerenderEditor();
    $<HTMLSelectElement>('[data-setting="timezone"]', app).focus();
    return;
  }
  dirty();
}
function rerenderEditor() {
  render();
}
function bindCollections() {
  $$<HTMLButtonElement>("[data-add-hours]", app).forEach((button) =>
    button.addEventListener("click", () => {
      (get(button.dataset.addHours!) as Weekly[]).push({
        day: 1,
        start: "09:00",
        end: "17:00",
      });
      rerenderEditor();
    }),
  );
  $$<HTMLButtonElement>("[data-remove]", app).forEach((button) =>
    button.addEventListener("click", async () => {
      const path = button.dataset.remove!;
      const index = Number(button.dataset.index);
      if (path === "types" && settings.types.length === 1) {
        showError(
          $("[data-global-error]", app),
          new Error("Keep one meeting type"),
        );
        return;
      }
      if (path === "locations") {
        const item = settings.locations[index];
        if (
          !(await confirmAction(
            t("Remove this location?", "¿Eliminar este lugar?"),
            t(
              "It will also be removed from all meeting types.",
              "También se eliminará de todos los tipos de reunión.",
            ),
            t("Remove location", "Eliminar lugar"),
          ))
        )
          return;
        settings.types.forEach(
          (type) =>
            (type.locationIds = type.locationIds.filter(
              (id) => id !== item.id,
            )),
        );
      }
      (get(path) as unknown[]).splice(index, 1);
      rerenderEditor();
    }),
  );
}
function blackoutScope(
  scope: Settings["blackouts"][number]["scope"],
  path?: string,
) {
  return `<label class="field">${t("Block", "Bloquear")}<select ${path ? `data-setting="${esc(path)}"` : "data-whole-scope"}><option value="all" ${scope !== "in-person" ? "selected" : ""}>${t("All meetings", "Todas las reuniones")}</option><option value="in-person" ${scope === "in-person" ? "selected" : ""}>${t("In-person only", "Solo presenciales")}</option></select></label>`;
}
// Keep references to disabled intervals until save. Filtering this ordered list
// restores split shifts exactly even when several days are toggled out of order.
let weekDraft: Weekly[];
function weeklyHours() {
  return [1, 2, 3, 4, 5, 6, 0]
    .map((day) => {
      const rows = settings.hours
        .map((row, index) => ({ row, index }))
        .filter((item) => item.row.day === day);
      const name = days[day];
      return `<div class="weekly-day" role="group" aria-label="${name}">
      <label class="active-toggle"><input type="checkbox" class="sr-only" role="switch" data-day="${day}" ${rows.length ? "checked" : ""}><span class="switch-track" aria-hidden="true"></span>${name}</label>
        ${rows.length ? `<button class="button" type="button" data-add-range="${day}" aria-label="${t("Add hours", "Añadir horario")} · ${name}">+</button>` : ""}
      ${
        rows.length
          ? rows
              .map(
                ({ row, index }, n) => `<div class="interval">
        ${timeRange(`hours.${index}`, row, true)}
        ${rows.length > 1 ? `<button class="button" type="button" data-delete-range="${index}" aria-label="${t("Remove hours", "Eliminar horario")} · ${name} · ${n + 1}">−</button>` : ""}
      </div>`,
              )
              .join("")
          : `<small>${t("Closed", "Cerrado")}</small>`
      }
    </div>`;
    })
    .join("");
}
function bindWeeklyHours() {
  const week = $("[data-week]", app);
  function redraw(focus: string) {
    week.innerHTML = weeklyHours();
    $(focus, week).focus();
    dirty();
  }
  week.addEventListener("change", (event) => {
    const input = event.target as HTMLInputElement;
    if (input.dataset.day === undefined) return;
    const day = Number(input.dataset.day);
    const enabled = new Set(settings.hours.map((row) => row.day));
    if (input.checked) {
      enabled.add(day);
      if (!weekDraft.some((row) => row.day === day))
        weekDraft.push({ day, start: "09:00", end: "17:00" });
    } else enabled.delete(day);
    settings.hours = weekDraft.filter((row) => enabled.has(row.day));
    redraw(`[data-day="${day}"]`);
  });
  week.addEventListener("click", (event) => {
    const button = (event.target as Element).closest("button");
    if (!button) return;
    if (button.dataset.deleteRange !== undefined) {
      const [row] = settings.hours.splice(
        Number(button.dataset.deleteRange),
        1,
      );
      weekDraft.splice(weekDraft.indexOf(row), 1);
      redraw(`[data-add-range="${row.day}"]`);
    } else {
      const index = settings.hours.length;
      settings.hours.push({
        day: Number(button.dataset.addRange),
        start: "18:00",
        end: "19:00",
      });
      weekDraft.push(settings.hours[index]);
      redraw(`[data-setting="hours.${index}.start"]`);
    }
  });
}
function blackoutTime(path: string, label: string) {
  const value = localInput(String(get(path)), settings.timezone);
  return `<div class="field" data-period><label class="field">${label}<input type="datetime-local" data-setting="${path}" data-datetime value="${value}" required aria-describedby="hint-${path}"></label><small class="help-text" id="hint-${path}" role="status"></small><select data-occurrence aria-label="${label} · ${t("UTC offset", "Desfase UTC")}" hidden></select></div>`;
}

function bindBlackout(group: HTMLElement) {
  const input = $<HTMLInputElement>("input", group);
  const choice = $<HTMLSelectElement>("select", group);
  const hint = $("small", group);
  const zone = settings.timezone;
  const key = input.dataset.setting!;
  const original = String(get(key));

  function update(reset: boolean) {
    let iso: string | undefined;
    let message = "";
    if (reset) choice.value = "";
    choice.hidden = true;
    if (input.value) {
      const wall = Temporal.PlainDateTime.from(input.value);
      const first = wall.toZonedDateTime(zone, { disambiguation: "earlier" });
      const last = wall.toZonedDateTime(zone, { disambiguation: "later" });
      const unchanged = localInput(original, zone) === input.value;
      if (!first.toPlainDateTime().equals(wall)) {
        message = t(
          "This local time does not exist. Choose another time.",
          "Este horario no existe. Elige otra hora.",
        );
      } else if (first.equals(last)) {
        iso = unchanged ? original : first.toInstant().toString();
      } else {
        const saved = unchanged
          ? Date.parse(original) >= last.epochMilliseconds
            ? "later"
            : "earlier"
          : "";
        const selected = choice.value || saved;
        choice.hidden = false;
        choice.replaceChildren(
          new Option(t("Choose a time", "Elige una hora"), ""),
          new Option(
            `${t("First", "Primera")} · UTC${first.offset}`,
            "earlier",
          ),
          new Option(`${t("Second", "Segunda")} · UTC${last.offset}`, "later"),
        );
        choice.value = selected;
        if (!selected)
          message = t(
            "This time occurs twice. Choose which one.",
            "Esta hora se repite. Elige cuál usar.",
          );
        else
          iso =
            selected === saved
              ? original
              : (selected === "later" ? last : first).toInstant().toString();
      }
    }
    input.setCustomValidity(message);
    hint.textContent = message || zone.replaceAll("_", " ");
    if (iso) put(key, iso);
  }
  update(true);
  input.oninput = () => {
    update(true);
    dirty();
  };
  choice.onchange = () => {
    update(false);
    dirty();
  };
}

function renderAvailability() {
  $("#panel-availability", app).innerHTML =
    `<div class="admin-layout"><section class="panel"><h2>${t("Weekly hours", "Horario semanal")}</h2><p>${t("Meetings must fit completely within these hours. Split overnight hours across two days.", "Las reuniones deben caber por completo en estas franjas. Divide los horarios nocturnos en dos días.")}</p><label class="field">${t("Schedule time zone", "Zona horaria de la agenda")}<select data-setting="timezone">${timezoneOptions(settings.timezone)}</select></label><div data-week>${weeklyHours()}</div></section><details class="panel fold" id="recurring"><summary><h2>${t("Recurring blackouts", "Bloqueos recurrentes")}</h2><small>${settings.recurringBlackouts.length}</small></summary><p>${t("Protect lunch, school runs, or any repeating time away. These override working hours.", "Protege la hora de comer, los trayectos al colegio o cualquier ausencia recurrente. Estos bloqueos tienen prioridad sobre el horario habitual.")}</p>${hours("recurringBlackouts", settings.recurringBlackouts, t("Recurring blackouts", "Bloqueos recurrentes"))}</details><details class="panel fold" id="temporary"><summary><h2>${t("Temporary blackouts", "Bloqueos temporales")}</h2><small>${settings.blackouts.length}</small></summary><p>${t("Block whole days or an exact period. These times are shown in", "Bloquea días completos o un periodo exacto. Estos horarios se muestran en")} <strong>${esc(settings.timezone)}</strong>.</p><div class="rows">${settings.blackouts.map((b, i) => `<div class="blackout-row">${field(`blackouts.${i}.label`, t("Label", "Nombre"))}${blackoutScope(b.scope, `blackouts.${i}.scope`)}${blackoutTime(`blackouts.${i}.start`, t("Starts", "Comienza"))}${blackoutTime(`blackouts.${i}.end`, t("Ends", "Termina"))}<button type="button" class="button" data-remove="blackouts" data-index="${i}" aria-label="${t("Remove blackout", "Eliminar bloqueo")} ${i + 1}">×</button></div>`).join("")}</div><div class="blackout-actions"><div class="cluster"><button class="button" type="button" data-add-blackout>+ ${t("Add period", "Añadir periodo")}</button></div><div class="blackout-day-actions" role="group" aria-labelledby="whole-days-heading" aria-describedby="whole-days-help"><h3 id="whole-days-heading">${t("Whole days", "Días completos")}</h3><p class="help-text" id="whole-days-help">${t("Both dates are included. Use the same date to block one day.", "Se incluyen ambas fechas. Usa la misma fecha para bloquear un solo día.")}</p><div class="cluster"><label class="field">${t("From date", "Desde el día")}<input type="date" data-whole-date required></label><label class="field">${t("Through date", "Hasta el día")}<input type="date" data-whole-end required></label>${blackoutScope("all")}<button class="button" type="button" data-add-day>+ ${t("Block dates", "Bloquear fechas")}</button></div></div></div></details></div>`;
  $$<HTMLElement>("[data-period]", app).forEach(bindBlackout);
  bindWeeklyHours();
  $("[data-add-blackout]", app).addEventListener("click", () => {
    const now = Temporal.Now.zonedDateTimeISO(settings.timezone)
      .round({ smallestUnit: "hour", roundingMode: "floor" })
      .toInstant();
    settings.blackouts.push({
      id: `away-${crypto.randomUUID().slice(0, 8)}`,
      label: "",
      start: now.toString(),
      end: now.add({ hours: 1 }).toString(),
    });
    rerenderEditor();
  });
  const fromDate = $<HTMLInputElement>("[data-whole-date]", app);
  const throughDate = $<HTMLInputElement>("[data-whole-end]", app);
  let previousFromDate = "";
  fromDate.addEventListener("input", () => {
    throughDate.min = fromDate.value;
    if (!throughDate.value || throughDate.value === previousFromDate)
      throughDate.value = fromDate.value;
    previousFromDate = fromDate.value;
    throughDate.setCustomValidity("");
  });
  throughDate.addEventListener("input", () =>
    throughDate.setCustomValidity(""),
  );
  $("[data-add-day]", app).addEventListener("click", () => {
    throughDate.setCustomValidity(
      throughDate.value && fromDate.value && throughDate.value < fromDate.value
        ? t(
            "The end date must be on or after the start date.",
            "La fecha final debe ser igual o posterior a la fecha inicial.",
          )
        : "",
    );
    if (!fromDate.reportValidity() || !throughDate.reportValidity()) return;
    const scope = $<HTMLSelectElement>("[data-whole-scope]", app).value as
      "all" | "in-person";
    const start = Temporal.PlainDate.from(fromDate.value)
      .toZonedDateTime(settings.timezone)
      .toInstant();
    const end = Temporal.PlainDate.from(throughDate.value)
      .add({ days: 1 })
      .toZonedDateTime(settings.timezone)
      .toInstant();
    settings.blackouts.push({
      id: `away-${crypto.randomUUID().slice(0, 8)}`,
      label:
        scope === "in-person"
          ? t("In-person unavailable", "Sin reuniones presenciales")
          : fromDate.value === throughDate.value
            ? t("Day off", "Día libre")
            : t("Days off", "Días libres"),
      scope,
      start: start.toString(),
      end: end.toString(),
    });
    rerenderEditor();
  });
}
function gapEditor(index: number) {
  const type = settings.types[index],
    gap = defaultMeetingGap(settings, type.mode);
  return quantity(
    `types.${index}.gap`,
    t("Gap", "Intervalo"),
    "min",
    0,
    240,
    "",
    type.gap ?? gap,
  );
}
function updateSummaries() {
  for (const [i, type] of settings.types.entries()) {
    const gap = type.gap ?? defaultMeetingGap(settings, type.mode);
    $(`#type-heading-${i} strong`, app).textContent =
      local(type.name) || t("New meeting", "Nueva reunión");
    $(`#type-heading-${i} small`, app).textContent =
      `${modeLabel(type.mode)} · ${type.duration} min · ${t("Gap", "Intervalo")} ${gap} min`;
    $(`[data-in-person="${i}"]`, app).hidden = type.mode !== "in-person";
  }
  settings.locations.forEach((l, i) => {
    $(`#location-heading-${i}`, app).textContent =
      local(l.name) || t("New location", "Nuevo lugar");
  });
  const active = settings.types.filter((type) => type.enabled).length;
  $("[data-type-count]", app).textContent = t(
    `${active} of ${settings.types.length} active`,
    `${active} de ${settings.types.length} activos`,
  );
  const times = settings.reminderHours.join(", ");
  $("[data-reminder-summary]", app).textContent = times
    ? t(`${times} h before`, `${times} h antes`)
    : t("Off", "Desactivados");
  $("[data-holiday-summary]", app).textContent = settings.blockUsFederalHolidays
    ? t("U.S. holidays", "Feriados de EE. UU.")
    : t("Off", "Desactivados");
}
function syncGapEditors() {
  $$<HTMLElement>("[data-gap-editor]", app).forEach((target) => {
    const i = Number(target.dataset.gapEditor);
    target.innerHTML = gapEditor(i);
    $(`[data-gap-hint="${i}"]`, app).textContent =
      defaultMeetingGap(settings, settings.types[i].mode) + " min";
  });
}
function syncContentLanguages() {
  $$(".bilingual-fields", app).forEach((node) =>
    node.classList.toggle("single-language", !settings.spanishEnabled),
  );
  $$<HTMLElement>('[data-content-language="es"]', app).forEach((node) => {
    node.hidden = !settings.spanishEnabled;
  });
}
function meetingShareControl(id: string) {
  return `<div class="meeting-share stack" data-meeting-share><button class="button" type="button" data-copy-meeting="${esc(id)}">${t("Copy link", "Copiar enlace")}</button><span class="help-text" role="status" data-share-status></span><label class="field" hidden>${t("Meeting link", "Enlace de la reunión")}<input readonly data-share-url></label></div>`;
}
function syncShareButtons() {
  if (!baseline) return;
  const saved = JSON.parse(baseline) as Settings;
  $$<HTMLButtonElement>("[data-copy-meeting]", app).forEach((button) => {
    const id = button.dataset.copyMeeting;
    const active =
      saved.types.some((type) => type.id === id && type.enabled) &&
      settings.types.some((type) => type.id === id && type.enabled);
    button.disabled = !active || saving;
    const root = button.closest<HTMLElement>("[data-meeting-share]")!;
    const status = $("[data-share-status]", root);
    if (!active) {
      status.textContent = t(
        "Save and activate this meeting to share it.",
        "Guarda y activa esta reunión para compartirla.",
      );
      $<HTMLInputElement>("[data-share-url]", root).parentElement!.hidden =
        true;
    } else if (button.dataset.active !== "true") {
      status.textContent = t(
        "Links use your saved settings.",
        "Los enlaces usan la configuración guardada.",
      );
    }
    button.dataset.active = String(active);
  });
}
function renderTypes() {
  $("#panel-types", app).innerHTML =
    `<div class="admin-layout"><section class="panel"><div class="between"><div><h2>${t("Meeting types", "Tipos de reunión")}</h2><small data-type-count></small></div><button class="button" type="button" data-add-type>+ ${t("New type", "Nuevo tipo")}</button></div>${settings.types.map((type, i) => `<div class="editor-card">${activeToggle(`types.${i}.enabled`, `type-heading-${i}`)}<details id="type-${esc(type.id)}" ${i === 0 ? "open" : ""}><summary id="type-heading-${i}"><strong></strong><small></small></summary><div class="stack">${bilingual(`types.${i}.name`, t("Name", "Nombre"))}${bilingual(`types.${i}.description`, t("Description", "Descripción"), true)}<div class="type-rules"><div data-gap-editor="${i}">${gapEditor(i)}</div>${quantity(`types.${i}.duration`, t("Duration", "Duración"), "min", 5, 240)}<label class="field">${t("Meeting service", "Modalidad de reunión")}<select data-setting="types.${i}.mode"><option value="meet" ${type.mode === "meet" ? "selected" : ""}>Google Meet</option><option value="zoom" ${type.mode === "zoom" ? "selected" : ""}>Zoom</option><option value="in-person" ${type.mode === "in-person" ? "selected" : ""}>${t("In person", "Presencial")}</option></select></label></div><small class="muted">${t("Use the default gap to follow changes in Settings.", "Usa el intervalo predeterminado para seguir los cambios en Configuración.")} <span data-gap-hint="${i}">${defaultMeetingGap(settings, type.mode)} min</span></small><fieldset data-in-person="${i}"><legend>${t("Allowed in-person locations", "Lugares presenciales permitidos")}</legend>${settings.locations.length ? settings.locations.map((l) => `<label class="check"><input type="checkbox" data-type-location="${i}" value="${esc(l.id)}" ${type.locationIds.includes(l.id) ? "checked" : ""}>${esc(local(l.name))}</label>`).join("") : `<p class="help-text">${t("Add locations below to offer in-person meetings.", "Añade lugares a continuación para ofrecer reuniones presenciales.")}</p>`}</fieldset><div class="between"><small>${t("Link ID", "ID del enlace")}: ${esc(type.id)}</small><button class="button danger" type="button" data-remove="types" data-index="${i}" ${settings.types.length === 1 ? "disabled" : ""}>${t("Remove type", "Eliminar tipo")}</button></div></div></details>${meetingShareControl(type.id)}</div>`).join("")}</section><section class="panel"><div class="between"><h2>${t("In-person locations", "Lugares presenciales")}</h2><button class="button" type="button" data-add-location>+ ${t("New location", "Nuevo lugar")}</button></div><p>${t("Each location has its own hours, inside your overall working hours. All hours use your schedule time zone.", "Cada lugar tiene su propio horario, dentro de tu horario general. Todos usan la zona horaria de tu agenda.")}</p>${settings.locations.map((l, i) => `<div class="editor-card">${activeToggle(`locations.${i}.enabled`, `location-heading-${i}`)}<details id="location-${esc(l.id)}"><summary id="location-heading-${i}"></summary><div class="stack">${bilingual(`locations.${i}.name`, t("Location name", "Nombre del lugar"))}${field(`locations.${i}.address`, t("Full street address", "Dirección postal completa"), { value: streetAddress(l.address) })}<p class="help-text">${t("Include street, city, state or region, postal code and country. This goes in the calendar invitation’s Location field.", "Incluye calle, ciudad, estado o región, código postal y país. Se incluirá en el campo Ubicación de la invitación.")}</p>${bilingual(`locations.${i}.instructions`, t("Arrival instructions (optional)", "Instrucciones de llegada (opcionales)"), true)}<p class="help-text">${t("Entry, parking or other details for your guest. Included in the invitation and booking emails; not shown on the public booking page.", "Acceso, estacionamiento u otros detalles para tu invitado. Se incluyen en la invitación y los correos de reserva; no aparecen en la página pública.")}</p>${hours(`locations.${i}.hours`, l.hours, t("Location hours", "Horario del lugar"))}<button class="button danger" type="button" data-remove="locations" data-index="${i}">${t("Remove location", "Eliminar lugar")}</button></div></details></div>`).join("")}</section></div>`;
  $$<HTMLButtonElement>("[data-copy-meeting]", app).forEach((button) => {
    button.addEventListener("click", async () => {
      const root = button.closest<HTMLElement>("[data-meeting-share]")!;
      const id = button.dataset.copyMeeting!;
      const saved = JSON.parse(baseline) as Settings;
      if (!saved.types.some((type) => type.id === id && type.enabled)) return;
      const path = saved.spanishEnabled
        ? bookingPath
        : bookingPath.replace(/^\/es\//, "/");
      const url = meetingUrl(location.origin, path, id);
      const status = $("[data-share-status]", root);
      const fallback = $<HTMLInputElement>("[data-share-url]", root);
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = t("Link copied.", "Enlace copiado.");
        fallback.parentElement!.hidden = true;
      } catch {
        fallback.value = url;
        fallback.parentElement!.hidden = false;
        fallback.focus();
        fallback.select();
        status.textContent = t(
          "Copy the selected link.",
          "Copia el enlace seleccionado.",
        );
      }
    });
  });
  syncShareButtons();
  function editNew(id: string) {
    rerenderEditor();
    const detail = $<HTMLDetailsElement>("#" + id, app);
    detail.open = true;
    $("input", detail).focus();
  }
  $("[data-add-type]", app).addEventListener("click", () => {
    settings.types.push({
      id: `meeting-${crypto.randomUUID().slice(0, 8)}`,
      name: { en: "New meeting", es: "Nueva reunión" },
      description: { en: "", es: "" },
      duration: 30,
      gap: null,
      mode: "meet",
      enabled: false,
      locationIds: [],
    });
    editNew("type-" + settings.types.at(-1)!.id);
  });
  $("[data-add-location]", app).addEventListener("click", () => {
    settings.locations.push({
      id: `place-${crypto.randomUUID().slice(0, 8)}`,
      name: { en: "New location", es: "Nuevo lugar" },
      address: { en: "", es: "" },
      instructions: { en: "", es: "" },
      hours: structuredClone(settings.hours),
      enabled: false,
    });
    editNew("location-" + settings.locations.at(-1)!.id);
  });
  $$<HTMLInputElement>("[data-type-location]", app).forEach((input) =>
    input.addEventListener("change", () => {
      const type = settings.types[Number(input.dataset.typeLocation)];
      type.locationIds = input.checked
        ? [...new Set([...type.locationIds, input.value])]
        : type.locationIds.filter((id) => id !== input.value);
      dirty();
    }),
  );
}
function renderSettings() {
  $("#panel-settings", app).innerHTML = `<div class="admin-layout">
    <section class="panel" data-booking-rules>
      <h2>${t("Booking boundaries", "Límites de reserva")}</h2>
      <div class="rule-grid">
        ${quantity("noticeHours", t("Minimum notice", "Antelación mínima"), t("hours", "horas"), 0, 720, t("How far in advance guests must book.", "Con cuánta antelación deben reservar los invitados."))}
        ${quantity("horizonDays", t("Booking window", "Plazo de reserva"), t("days", "días"), 1, 180, t("How far ahead guests can book.", "Hasta cuándo pueden reservar los invitados."))}
        ${quantity("cancelHours", t("Change deadline", "Plazo de cambios"), t("hours", "horas"), 0, 720, t("How long before a meeting guests must cancel or reschedule.", "Antelación necesaria para que los invitados cancelen o cambien una reunión."))}
        ${quantity("dailyLimit", t("Daily limit", "Límite diario"), t("per day", "al día"), 0, 100, t("Maximum meetings per day in your schedule time zone. Zero means no limit.", "Máximo de reuniones al día en tu zona horaria. Cero significa sin límite."))}
        ${quantity("defaultGaps.video", t("Video gap", "Pausa en línea"), "min", 0, 240, t("Default time before and after video meetings. Each meeting type can override it.", "Tiempo antes y después de cada videollamada. Puedes cambiarlo por tipo de reunión."))}
        ${quantity("defaultGaps.inPerson", t("In-person gap", "Pausa presencial"), "min", 0, 240, t("Default time before and after in-person meetings, including travel.", "Tiempo antes y después de las reuniones presenciales, incluidos los traslados."))}
      </div>
    </section>
    <section class="panel" data-bookings-view>
      <h2>${t("Bookings view", "Vista de reservas")}</h2>
      <div class="form-grid">
        <div class="field quantity"><div class="field-heading">
          <label for="past-window">${t("Past meetings", "Reuniones anteriores")}</label>
          <span data-help="${t("Counted from the end of each meeting. Older records are kept.", "Se cuenta desde el final de cada reunión. Se conservan los registros anteriores.")}"></span></div>
          <select id="past-window" data-number data-setting="pastMeetingDays">
            ${PAST_MEETING_DAYS.map((days) => `<option value="${days}" ${settings.pastMeetingDays === days ? "selected" : ""}>${t(`Last ${days} days`, `Últimos ${days} días`)}</option>`).join("")}
          </select>
        </div>
        ${quantity("cancelledBookingRetentionDays", t("Hide cancelled after", "Ocultar canceladas tras"), t("days", "días"), 0, 365, t("Counted from cancellation. Zero hides cancelled meetings immediately. Records are kept.", "Se cuenta desde la cancelación. Cero oculta las reuniones canceladas de inmediato. Se conservan los registros."))}
      </div>
    </section>
    <div class="panel preferences">
      <section data-booking-page>
        ${activeToggle("enabled", "booking-active-help")}
        <details id="booking-page" class="fold"><summary class="booking-page-heading"><h2>${t("Your booking page", "Tu página de reservas")}</h2></summary>
          <div class="stack"><p class="help-text" id="booking-active-help">${t("Turn off to pause new bookings. Existing meetings stay on the calendar and can still be managed. Save changes to apply.", "Desactiva para pausar nuevas reservas. Las reuniones existentes siguen en el calendario y se pueden gestionar. Guarda los cambios para aplicar.")}</p><div class="form-grid">${field("name", t("Display name", "Nombre público"), { required: true, help: t("Used on your booking page, calendar invitations and booking emails.", "Se usa en tu página de reservas, invitaciones de calendario y correos de reserva.") })}${field("brand.name", t("Brand name", "Nombre de marca"), { help: t("Leave empty to show only Scheduler. A logo image replaces the header text.", "Déjalo vacío para mostrar solo Scheduler. La imagen del logotipo reemplaza el texto del encabezado.") })}</div>${bilingual("intro", t("Short introduction", "Introducción breve"), true)}<div data-logo-editor></div><label class="field">${t("Primary color", "Color principal")}<div class="color-field"><input type="color" value="${esc(settings.brand.primary)}" data-setting="brand.primary"><span class="help-text">${t("Used for actions in light mode. Text contrast is adjusted automatically.", "Se usa en las acciones del modo claro. El contraste del texto se ajusta automáticamente.")}</span></div></label>${check("spanishEnabled", t("Offer Spanish", "Ofrecer español"))}<p class="help-text">${t("Show Spanish on your site and in content editors. Turning it off keeps your translations for later.", "Muestra español en tu sitio y en los campos de contenido. Al desactivarlo, se conservan las traducciones.")}</p></div>
        </details>
      </section>
      <details class="fold" id="reminders" data-reminder-settings><summary><h2>${t("Reminders", "Recordatorios")}</h2><small data-reminder-summary></small></summary>
        <p>${t("Up to three email reminders for new or rescheduled meetings. Remove all reminders to turn them off.", "Hasta tres recordatorios por correo para reuniones nuevas o reprogramadas. Elimina todos para desactivarlos.")}</p><div class="rows">${settings.reminderHours.map((hours, i) => `<div class="reminder-row">${quantity(`reminderHours.${i}`, `${t("Reminder", "Recordatorio")} ${i + 1}`, t("hours", "horas"), 1, 168)}<button class="button" type="button" data-remove-reminder="${i}" aria-label="${t("Remove reminder", "Eliminar recordatorio")} ${i + 1}">×</button></div>`).join("")}</div><button class="button" type="button" data-add-reminder ${settings.reminderHours.length >= 3 ? "disabled" : ""}>+ ${t("Add reminder", "Añadir recordatorio")}</button><p class="help-text">${t("Choose different times, from 1 to 168 hours before the meeting. Confirmations and calendar invitations always send.", "Elige horarios distintos, entre 1 y 168 horas antes de la reunión. Siempre se envían la confirmación y la invitación al calendario.")}</p>
      </details>
      <details class="fold" id="holidays" data-holiday-settings><summary><h2>${t("Automatic blackouts", "Bloqueos automáticos")}</h2><small data-holiday-summary></small></summary>
        ${check("blockUsFederalHolidays", t("Block U.S. federal holidays", "Bloquear los feriados federales de EE. UU."))}<p class="help-text">${t("Blocks all meeting types on the 11 annual federal holidays and their observed weekdays, using your schedule time zone.", "Bloquea todos los tipos de reunión durante los 11 feriados federales anuales y los días laborables en que se observan, según la zona horaria de tu agenda.")}</p><a class="help-text" href="https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/" target="_blank" rel="noopener noreferrer">${t("View the federal holiday calendar", "Ver el calendario de feriados federales")} ↗</a>
      </details>
      <details class="fold" id="connections"><summary><h2>${t("Calendar connections", "Conexiones de calendario")}</h2><small data-connection-state></small></summary>
        <p>${t("Google receives new bookings. Only the calendars you select below block time.", "Google recibe las nuevas reservas. Solo los calendarios seleccionados bloquean horarios.")}</p><div data-connections></div>
      </details>
      <details class="fold" id="other" data-other-settings><summary><h2>${t("Other", "Otros")}</h2></summary>
        <button type="button" class="button" data-logout-all>${t("Sign out everywhere", "Cerrar sesión en todos los dispositivos")}</button>
      </details>
    </div></div>`;
  $("[data-logout-all]", app).addEventListener(
    "click",
    () => void logout(true),
  );
  renderLogoEditor();
  renderConnections();
  validateReminderFields();
  $("[data-add-reminder]", app).addEventListener("click", () => {
    if (settings.reminderHours.length >= 3) return;
    settings.reminderHours.push(
      [24, 1, 48].find((hour) => !settings.reminderHours.includes(hour))!,
    );
    rerenderEditor();
    $<HTMLInputElement>(
      `[data-setting="reminderHours.${settings.reminderHours.length - 1}"]`,
      app,
    ).focus();
  });
  $$<HTMLButtonElement>("[data-remove-reminder]", app).forEach((button) =>
    button.addEventListener("click", () => {
      settings.reminderHours.splice(Number(button.dataset.removeReminder), 1);
      rerenderEditor();
      $("[data-add-reminder]", app).focus();
    }),
  );
}
function validateReminderFields() {
  $$<HTMLInputElement>('[data-setting^="reminderHours."]', app).forEach(
    (input) => {
      input.setCustomValidity(
        settings.reminderHours.filter((hours) => hours === Number(input.value))
          .length > 1
          ? t(
              "Choose a different time for each reminder.",
              "Elige un horario distinto para cada recordatorio.",
            )
          : "",
      );
    },
  );
}
function renderLogoEditor() {
  const target = $("[data-logo-editor]", app);
  const preview =
    logoPreview?.url === settings.brand.logoUrl
      ? logoPreview.data
      : safeHttps(settings.brand.logoUrl);
  target.innerHTML = `<div class="logo-editor"><div class="logo-controls"><label class="field">${t("Logo image (optional)", "Imagen del logotipo (opcional)")}<input type="file" accept="${LOGO_TYPES.join(",")}" data-logo-file aria-describedby="logo-help" ${logoUploading ? "disabled" : ""}></label><p class="help-text" id="logo-help">${t("PNG or JPEG, up to", "PNG o JPEG, hasta")} ${LOGO_MAX_BYTES / 1_000_000} MB. ${t("Recommended:", "Recomendado:")} ${LOGO_RECOMMENDED_DIMENSION} × ${LOGO_RECOMMENDED_DIMENSION} px. ${t("Maximum:", "Máximo:")} ${LOGO_MAX_DIMENSION} × ${LOGO_MAX_DIMENSION} px. ${t("Use a transparent PNG to keep the background clear.", "Usa un PNG transparente para mantener el fondo sin color.")}</p><p class="help-text" data-logo-status role="status">${logoUploading ? t("Uploading image…", "Subiendo imagen…") : ""}</p><div data-logo-error></div></div><div class="logo-visual">${preview ? `<div class="logo-preview"><img src="${esc(preview)}" alt="${t("Logo preview", "Vista previa del logotipo")}"></div><button type="button" class="button" data-remove-logo ${logoUploading ? "disabled" : ""}>${t("Remove logo", "Eliminar logotipo")}</button>` : `<p class="help-text">${t("Using the Scheduler icon.", "Se está usando el icono de Scheduler.")}</p>`}</div></div>`;
  $("[data-logo-file]", target).addEventListener("change", (event) => {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) void uploadLogo(file);
  });
  target.querySelector("[data-remove-logo]")?.addEventListener("click", () => {
    settings.brand.logoUrl = "";
    logoPreview = undefined;
    renderLogoEditor();
    dirty();
  });
}
async function uploadLogo(file: File) {
  if (logoUploading || saving) return;
  const error = (code: string) => Object.assign(new Error(code), { code });
  logoUploading = true;
  renderLogoEditor();
  dirty();
  try {
    if (file.size > LOGO_MAX_BYTES) throw error("logo_too_large");
    if (!LOGO_TYPES.includes(file.type)) throw error("invalid_logo");
    const dimensions = imageDimensions(
      new Uint8Array(await file.arrayBuffer()),
      file.type,
    );
    if (!dimensions) throw error("invalid_logo");
    if (Math.max(dimensions.width, dimensions.height) > LOGO_MAX_DIMENSION)
      throw error("logo_dimensions");
    // Render the oriented pixels once. Preview and upload the same derivative.
    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    }).catch(() => {
      throw error("invalid_logo");
    });
    const canvas = document.createElement("canvas");
    try {
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext("2d");
      if (!context) throw error("invalid_logo");
      context.drawImage(bitmap, 0, 0);
    } finally {
      bitmap.close();
    }
    const image = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, file.type, 0.94),
    );
    if (!image || image.type !== file.type) throw error("invalid_logo");
    if (image.size > LOGO_MAX_BYTES) throw error("logo_too_large");
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(error("invalid_logo"));
      reader.readAsDataURL(image);
    });
    const result = (await api.request("/admin/logo", {
      method: "POST",
      body: image,
      headers: { "Content-Type": file.type },
    })) as { url: string };
    settings.brand.logoUrl = result.url;
    logoPreview = { url: result.url, data };
    logoUploading = false;
    renderLogoEditor();
    $("[data-logo-status]", app).textContent = t(
      "Image ready. Save changes to publish it.",
      "Imagen lista. Guarda los cambios para publicarla.",
    );
  } catch (error) {
    logoUploading = false;
    renderLogoEditor();
    const target = $("[data-logo-error]", app);
    showError(target, error);
    if ((error as { status?: number }).status === 503)
      target.textContent = t(
        "The image couldn’t be uploaded. Please try again.",
        "No se pudo subir la imagen. Inténtalo de nuevo.",
      );
  } finally {
    dirty();
  }
}
function mailNotice({ heldMail = 0, mailIssues = [] }: Connections) {
  if (!heldMail && !mailIssues.length) return "";
  const count = (n: number) => (n >= 100 ? "100+" : String(n));
  const audience = {
    guest: t("Guest", "Invitado"),
    owner: t("Owner", "Organizador"),
    login: t("Sign-in", "Inicio de sesión"),
    unknown: t("Other", "Otros"),
  };
  const reason = {
    rejected: t("Rejected by Resend", "Rechazado por Resend"),
    uncertain: t("Delivery uncertain", "Entrega incierta"),
    retrying: t("Retry pending", "Reintento pendiente"),
    expired: t("Expired", "Caducado"),
    obsolete: t("No longer current", "Ya no corresponde"),
    unknown: t("Reason unavailable", "Motivo desconocido"),
  };
  const title = heldMail
    ? `${t("Held email messages", "Mensajes de correo retenidos")} · ${count(heldMail)}`
    : t("Email delivery", "Entrega de correo");
  const rows = mailIssues
    .map(
      (issue) =>
        `<li>${esc(audience[issue.audience])} · ${esc(reason[issue.reason])} · ${esc(count(issue.count))}</li>`,
    )
    .join("");
  const guidance = [];
  if (heldMail)
    guidance.push(
      t(
        "Automatic retries stopped for held mail. Check delivery history in Resend before any manual send.",
        "Se detuvieron los reintentos del correo retenido. Revisa el historial de entregas en Resend antes de enviar correo manualmente.",
      ),
    );
  if (mailIssues.some((i) => i.reason === "retrying"))
    guidance.push(
      t("Wait for pending retries.", "Espera los reintentos pendientes."),
    );
  if (mailIssues.some((i) => i.reason === "expired" || i.reason === "obsolete"))
    guidance.push(
      t(
        "Do not resend expired or outdated messages.",
        "No reenvíes mensajes caducados ni desactualizados.",
      ),
    );
  return `<div class="notice" data-mail><strong>${title}</strong>${rows ? `<ul>${rows}</ul>` : ""}<p>${esc(guidance.join(" "))}</p></div>`;
}

function renderConnections() {
  const target = $("[data-connections]", app);
  const c = connections;
  const saved: Settings = JSON.parse(baseline);
  const stale = c.revision !== undefined && c.revision !== revision;
  const issues = stale ? [] : c.issues;
  const needsCheck = stale || (c.ready && c.checkStale);
  const label = needsCheck
    ? t("Check saved settings", "Verifica la configuración guardada")
    : !c.ready
      ? t("Setup needed", "Falta configuración")
      : !saved.enabled
        ? t("Bookings paused", "Reservas en pausa")
        : t("Configured", "Configurado");
  $("[data-connection-state]", app).textContent = label;
  const lastRead =
    stale || c.checkStale
      ? t(
          "Settings changed. Verify connections again.",
          "La configuración cambió. Vuelve a verificar las conexiones.",
        )
      : c.lastVerified
        ? `${t("Last successful conflict check", "Última consulta de conflictos correcta")} · ${dateLabel(c.lastVerified, saved.timezone)} (${saved.timezone})`
        : t(
            "No successful conflict check yet. Verify connections.",
            "Aún no se han comprobado los conflictos. Verifica las conexiones.",
          );
  const checklist = [
    saved.enabled
      ? t("New bookings enabled", "Nuevas reservas habilitadas")
      : t("New bookings paused", "Nuevas reservas en pausa"),
    saved.hours.length
      ? t("Weekly hours saved", "Horario semanal guardado")
      : connectionIssue("hours_required"),
    saved.types.some((type) => type.enabled)
      ? t("Meeting types enabled", "Tipos de reunión habilitados")
      : connectionIssue("meeting_type_required"),
    lastRead,
  ];
  const guidance = issues
    .filter(
      (issue) => !["hours_required", "meeting_type_required"].includes(issue),
    )
    .map(connectionIssue);
  target.innerHTML = `<div class="between connections-heading"><button class="button" type="button" data-verify>${t("Verify connections", "Verificar conexiones")}</button></div><div data-setup role="status"><strong>${t("Saved settings", "Configuración guardada")}</strong><ul>${checklist.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>${mailNotice(c)}${guidance.length ? `<div class="notice"><strong>${t("Needs attention", "Requiere atención")}</strong><ul>${[...new Set(guidance)].map((line) => `<li>${esc(line)}</li>`).join("")}</ul></div>` : ""}</div><div data-connection-error></div><div class="connection-card"><div class="between"><h3>Google Calendar</h3><div class="connection-status"><span class="status-pill ${c.google.connected ? "good" : ""}">${c.google.connected ? t("Connected", "Conectado") : t("Not connected", "Sin conectar")}</span>${c.google.connected && c.google.email ? `<span class="connection-email">${esc(c.google.email)}</span>` : ""}</div></div><p>${t("New meetings are added automatically to your main Google calendar.", "Las reuniones se añaden automáticamente a tu calendario principal de Google.")}</p><div class="cluster"><a class="button" data-oauth href="/api/admin/connect/google">${c.google.connected ? t("Reconnect Google", "Reconectar Google") : t("Connect Google", "Conectar Google")}</a>${c.google.connected ? `<button type="button" class="button danger" data-disconnect="google">${t("Disconnect", "Desconectar")}</button>` : ""}</div></div><div class="connection-card"><div class="between"><h3>iCloud Calendar</h3><span class="status-pill ${c.icloud.connected ? "good" : ""}">${c.icloud.connected ? t("Connected", "Conectado") : t("Not connected", "Sin conectar")}</span></div><p>${t("Connect directly for family-calendar conflicts using an Apple app-specific password.", "Conecta directamente para consultar conflictos del calendario familiar con una contraseña de aplicación de Apple.")}</p><form class="stack" data-icloud-form><div class="form-grid"><label class="field">${t("Apple Account email", "Correo de tu cuenta de Apple")}<input type="email" name="username" autocomplete="username" required></label><label class="field">${t("App-specific password", "Contraseña de aplicación")}<input type="password" name="password" autocomplete="new-password" required></label></div><div class="cluster"><button class="button" type="submit">${c.icloud.connected ? t("Update connection", "Actualizar conexión") : t("Connect iCloud", "Conectar iCloud")}</button>${c.icloud.connected ? `<button class="button danger" type="button" data-disconnect="icloud">${t("Disconnect", "Desconectar")}</button>` : ""}<a class="help-text" href="https://support.apple.com/102654" target="_blank" rel="noopener noreferrer">${t("Create an app-specific password", "Crear una contraseña de aplicación")} ↗</a></div></form></div><div class="connection-card"><div class="between"><h3>Zoom</h3><span class="status-pill ${c.zoom.connected ? "good" : ""}">${c.zoom.connected ? t("Connected", "Conectado") : t("Not connected", "Sin conectar")}</span></div><p>${t("Needed only for enabled Zoom meeting types.", "Solo es necesario para los tipos de reunión por Zoom habilitados.")}</p><div class="cluster"><a class="button" data-oauth href="/api/admin/connect/zoom">${c.zoom.connected ? t("Reconnect Zoom", "Reconectar Zoom") : t("Connect Zoom", "Conectar Zoom")}</a>${c.zoom.connected ? `<button type="button" class="button danger" data-disconnect="zoom">${t("Disconnect", "Desconectar")}</button>` : ""}</div></div><hr class="divider"><h3>${t("Calendars that block bookings", "Calendarios que bloquean reservas")}</h3><p class="help-text">${t("Calendar names come from Google or iCloud, including any symbols. Similar names can belong to different calendars. Only checked calendars block bookings.", "Los nombres vienen de Google o iCloud, incluidos sus símbolos. Nombres parecidos pueden corresponder a calendarios distintos. Solo los calendarios marcados bloquean reservas.")} ${t("Select your subscribed Proton calendar under Google. Subscription changes can take time to appear.", "Selecciona el calendario de Proton suscrito en Google. Los cambios de la suscripción pueden tardar en aparecer.")}</p><div class="calendar-list">${c.calendars.map((cal) => `<label class="check calendar-label"><input type="checkbox" data-calendar="${esc(cal.provider)}" value="${esc(cal.id)}" ${(cal.provider === "google" ? settings.googleCalendars : settings.icloudCalendars).includes(cal.id) ? "checked" : ""}><span>${esc(cal.name)}<small>${cal.provider === "google" ? "Google Calendar" : "iCloud"}</small></span></label>`).join("") || `<p class="help-text">${t("Connect a calendar account to choose blocking calendars.", "Conecta una cuenta de calendario para elegir los calendarios que bloquean horarios.")}</p>`}</div>${check("requireIcloud", t("Require iCloud conflict checking before accepting bookings", "Exigir la consulta de conflictos de iCloud antes de aceptar reservas"))}`;
  $("[data-verify]", target).addEventListener(
    "click",
    () => void connectionAction("/admin/verify", "POST", {}),
  );
  $$<HTMLInputElement>("[data-calendar]", target).forEach((input) =>
    input.addEventListener("change", () => {
      const key =
        input.dataset.calendar === "google"
          ? "googleCalendars"
          : "icloudCalendars";
      settings[key] = input.checked
        ? [...new Set([...settings[key], input.value])]
        : settings[key].filter((id) => id !== input.value);
      dirty();
    }),
  );
  $$<HTMLButtonElement>("[data-disconnect]", target).forEach((button) =>
    button.addEventListener("click", async () => {
      if (hasPendingSettings()) {
        const message = $("[data-connection-error]", app);
        message.className = "notice error";
        message.setAttribute("role", "alert");
        message.textContent = t(
          "Save your current changes before disconnecting an account.",
          "Guarda los cambios actuales antes de desconectar una cuenta.",
        );
        return;
      }
      if (
        !(await confirmAction(
          t("Disconnect this account?", "¿Desconectar esta cuenta?"),
          t(
            "New bookings will be paused. Existing bookings remain on your calendar.",
            "Las nuevas reservas se pausarán. Las reservas existentes permanecerán en tu calendario.",
          ),
          t("Disconnect", "Desconectar"),
        ))
      )
        return;
      const before = JSON.stringify(settings);
      if (
        await connectionAction(
          `/admin/connections/${button.dataset.disconnect}`,
          "DELETE",
          undefined,
        )
      ) {
        if (JSON.stringify(settings) === before) await loadDashboard();
        else {
          settings.enabled = false;
          dirty();
        }
      }
    }),
  );
  $$<HTMLAnchorElement>("[data-oauth]", target).forEach((link) =>
    link.addEventListener("click", (event) => {
      if (
        !guard.confirmTransition(
          t(
            "You have unsaved changes. Leave without saving?",
            "Tienes cambios sin guardar. ¿Salir sin guardarlos?",
          ),
        )
      )
        event.preventDefault();
    }),
  );
  $<HTMLFormElement>("[data-icloud-form]", target).addEventListener(
    "submit",
    async (event) => {
      event.preventDefault();
      const form = event.currentTarget as HTMLFormElement;
      const data = new FormData(form);
      const password = String(data.get("password") || "");
      $<HTMLInputElement>("input[name=password]", form).value = "";
      await connectionAction("/admin/connections/icloud", "POST", {
        username: String(data.get("username") || ""),
        password,
      });
    },
  );
}
function connectionIssue(code: string) {
  const lower = code.toLowerCase();
  if (lower === "icloud_reconnect_required")
    return t(
      "iCloud rejected the saved credentials or calendar access. Update the iCloud connection with an Apple app-specific password, then verify connections.",
      "iCloud rechazó las credenciales guardadas o el acceso al calendario. Actualiza la conexión de iCloud con una contraseña de aplicación de Apple y verifica las conexiones.",
    );
  if (
    ["icloud_unavailable", "icloud_incomplete", "icloud_rate_limited"].includes(
      lower,
    )
  )
    return t(
      "iCloud could not complete the calendar check. Wait a moment, then verify connections again.",
      "iCloud no pudo completar la consulta del calendario. Espera un momento y vuelve a verificar las conexiones.",
    );
  if (lower === "hours_required")
    return t(
      "Add weekly hours in Availability.",
      "Añade un horario semanal en Disponibilidad.",
    );
  if (lower === "meeting_type_required")
    return t(
      "Enable a meeting type in Meeting types.",
      "Activa una opción en Tipos de reunión.",
    );
  if (lower === "setup_required")
    return t(
      "Check the Worker’s sign-in, email and Turnstile configuration.",
      "Revisa la configuración de acceso, correo y Turnstile del Worker.",
    );
  if (lower === "zoom_not_configured")
    return t(
      "Configure Zoom OAuth in the Worker before connecting.",
      "Configura Zoom OAuth en el Worker antes de conectarte.",
    );
  if (lower === "google_not_configured")
    return t(
      "Configure Google OAuth in the Worker before connecting.",
      "Configura Google OAuth en el Worker antes de conectarte.",
    );
  if (lower === "google_reconnect_required")
    return t(
      "Reconnect Google Calendar, then verify connections.",
      "Vuelve a conectar Google Calendar y verifica las conexiones.",
    );
  if (lower === "zoom_reconnect_required")
    return t(
      "Reconnect Zoom, then verify connections.",
      "Vuelve a conectar Zoom y verifica las conexiones.",
    );
  if (/^(google|zoom)_(unavailable|incomplete|rate_limited)$/.test(lower)) {
    const provider = lower.startsWith("google") ? "Google Calendar" : "Zoom";
    return t(
      `${provider} could not complete the check. Try verifying again shortly.`,
      `${provider} no pudo completar la comprobación. Vuelve a verificar en unos momentos.`,
    );
  }
  if (lower.includes("google"))
    return t(
      "Connect Google and verify the selected calendars.",
      "Conecta Google y verifica los calendarios seleccionados.",
    );
  if (lower.includes("icloud"))
    return t(
      "Connect iCloud and select the family calendars that should block time.",
      "Conecta iCloud y selecciona los calendarios familiares que deben bloquear horarios.",
    );
  if (lower.includes("zoom"))
    return t(
      "Connect Zoom or disable Zoom meeting types.",
      "Conecta Zoom o desactiva los tipos de reunión por Zoom.",
    );
  if (lower.includes("turnstile"))
    return t(
      "Turnstile needs to be configured.",
      "Falta configurar Turnstile.",
    );
  if (lower.includes("resend") || lower.includes("email"))
    return t(
      "Email delivery needs to be configured.",
      "Falta configurar el envío de correo.",
    );
  return t(
    "A connection needs attention. Verify connections to try again.",
    "Una conexión requiere atención. Verifica las conexiones para reintentar.",
  );
}
async function connectionAction(path: string, method: string, body: unknown) {
  const target = $("[data-connections]", app);
  $$<HTMLButtonElement>("button", target).forEach(
    (button) => (button.disabled = true),
  );
  try {
    connections = (await api.request(path, { method, body })) as Connections;
    renderConnections();
    return true;
  } catch (e) {
    showError($("[data-connection-error]", app), e);
    $$<HTMLButtonElement>("button", target).forEach(
      (button) => (button.disabled = false),
    );
    return false;
  }
}
function bookingIssue(booking: PublicBooking) {
  const code = booking.error || "";
  if (["google_reconnect_required", "google_not_connected"].includes(code))
    return t(
      "Reconnect Google Calendar in Settings, then verify the connection and refresh this booking’s status.",
      "Vuelve a conectar Google Calendar en Configuración, verifica la conexión y actualiza el estado de esta reserva.",
    );
  if (code === "zoom_write_uncertain")
    return t(
      "Check this meeting in Zoom: the result of its last update is unknown. The scheduler is checking for the existing meeting. Cancellation may remain pending until that is resolved.",
      "Revisa esta reunión en Zoom: se desconoce el resultado de su última actualización. El sistema está buscando la reunión existente. La cancelación puede quedar pendiente hasta que se resuelva.",
    );
  if (["zoom_reconnect_required", "zoom_not_connected"].includes(code))
    return t(
      "Reconnect Zoom in Settings, then verify the connection and refresh this booking’s status.",
      "Vuelve a conectar Zoom en Configuración, verifica la conexión y actualiza el estado de esta reserva.",
    );
  if (code === "email_delivery_pending")
    return t(
      "Email delivery has not been confirmed. A retry is queued; check Resend’s delivery history if this continues. The booking status is shown separately above.",
      "No se ha confirmado la entrega del correo. Hay un reintento pendiente; revisa el historial de Resend si esto continúa. El estado de la reserva se muestra por separado arriba.",
    );
  if (code === "email_needs_attention")
    return t(
      "Email delivery needs review. Automatic sending has stopped for this message. Check Resend’s delivery history and correct any rejection before sending it manually.",
      "La entrega del correo requiere revisión. El envío automático de este mensaje se ha detenido. Revisa el historial de Resend y corrige cualquier rechazo antes de enviarlo manualmente.",
    );
  if (code === "booking_needs_attention")
    return t(
      "A calendar conflict was found after a video meeting may have been created. Inspect the Google Calendar and Zoom records; this booking is still unresolved.",
      "Se detectó un conflicto de calendario después de que posiblemente se creara una videollamada. Revisa los registros de Google Calendar y Zoom; esta reserva sigue sin resolverse.",
    );
  if (["conference_pending", "conference_repair_pending"].includes(code))
    return t(
      "The Google Meet link is not ready yet. The scheduler will check again; refresh this list to see the latest booking status.",
      "El enlace de Google Meet todavía no está listo. El sistema volverá a comprobarlo; actualiza esta lista para ver el estado más reciente.",
    );
  if (code === "slot_unavailable")
    return booking.status === "confirmed"
      ? t(
          "The requested new time became unavailable. The original meeting remains confirmed.",
          "El nuevo horario solicitado dejó de estar disponible. La reunión original sigue confirmada.",
        )
      : t(
          "This time became unavailable before the booking was confirmed. You can cancel this record and arrange another time.",
          "Este horario dejó de estar disponible antes de confirmar la reserva. Puedes cancelar este registro y acordar otro horario.",
        );
  if (code.startsWith("icloud_") || code.startsWith("calendar_"))
    return t(
      "Calendar conflicts could not be checked completely. Verify the calendar connections and selected blocking calendars in Settings.",
      "No se pudieron comprobar todos los conflictos. Verifica las conexiones y los calendarios que bloquean horarios en Configuración.",
    );
  return t(
    "A provider could not complete this operation. Verify its connection in Settings, inspect the provider’s records, and refresh this booking’s status.",
    "Un proveedor no pudo completar esta operación. Verifica su conexión en Configuración, revisa sus registros y actualiza el estado de esta reserva.",
  );
}
function bookingActions(booking: PublicBooking) {
  if (!["confirmed", "pending", "failed"].includes(booking.status)) return "";
  return `<div class="cluster">${booking.status === "confirmed" ? `<button class="button" type="button" data-admin-reschedule="${esc(booking.id)}">${t("Reschedule", "Cambiar horario")}</button>` : ""}<button class="button danger" type="button" data-admin-cancel="${esc(booking.id)}">${t("Cancel", "Cancelar")}</button></div>`;
}
function bookingMessageField() {
  return `<label class="field">${t("Message to guest (optional)", "Mensaje para el invitado (opcional)")}<textarea name="message" rows="4" maxlength="2000"></textarea><small>${t("Included in the guest’s email once the calendar change is confirmed. Up to 2,000 characters.", "Se incluye en el correo al invitado cuando se confirma el cambio en el calendario. Hasta 2.000 caracteres.")}</small></label>`;
}
const movePickers = new Set<LazySlotPicker>();
function attachOwnerPicker(
  form: HTMLFormElement,
  b: PublicBooking,
  saved: Settings,
) {
  const zone = saved.timezone;
  const field = $<HTMLInputElement>("[name=start]", form);
  const preview = $("[data-move-review]", form);
  const choices = $<HTMLDetailsElement>("[data-move-options]", form);
  let selected = new Date(b.start).toISOString();
  const review = () => {
    preview.textContent = selected
      ? [
          `${dateLabel(selected, zone)} (${zone})`,
          ...(zone === b.timezone
            ? []
            : [
                `${t("Guest time", "Hora del invitado")} · ${dateLabel(selected, b.timezone)} (${b.timezone})`,
              ]),
        ].join(" · ")
      : field.validationMessage;
  };
  field.addEventListener("input", () => {
    selected = "";
    field.setCustomValidity("");
    if (field.value) {
      try {
        const time = Temporal.PlainDateTime.from(field.value).toZonedDateTime(
          zone,
          { disambiguation: "reject" },
        );
        selected = new Date(time.epochMilliseconds).toISOString();
      } catch {
        field.setCustomValidity(
          t(
            "This local time is missing or repeated. Choose an available time to specify the exact start.",
            "Esta hora local no existe o se repite. Elige un horario disponible para indicar el inicio exacto.",
          ),
        );
      }
    }
    review();
  });
  choices.addEventListener("toggle", () => {
    if (!choices.open || choices.dataset.loaded) return;
    choices.dataset.loaded = "true";
    const picker = new LazySlotPicker($("[data-owner-picker]", choices), {
      ownerBooking: b.id,
      timezone: zone,
      noticeHours: saved.noticeHours,
      horizon: saved.horizonDays,
      onSelect: (iso) => {
        selected = iso;
        field.value = localInput(iso, zone);
        field.setCustomValidity("");
        review();
        choices.open = false;
        field.focus();
      },
    });
    movePickers.add(picker);
  });
  review();
  return () => selected;
}
function clearMovePickers() {
  for (const picker of movePickers) picker.destroy();
  movePickers.clear();
}
function bookingRow(b: PublicBooking, zone: string, ended: boolean) {
  const status =
    ended && b.status === "confirmed"
      ? t("Ended", "Finalizada")
      : statusLabel(b.status);
  const service = b.location || modeLabel(b.mode);
  const date = (options: Intl.DateTimeFormatOptions) =>
    esc(dateLabel(b.start, zone, options));
  return `<details class="booking-row" data-booking="${esc(b.id)}" ${b.error ? "open" : ""}>
    <summary>
      ${ended || b.status === "cancelled" ? "" : `<span class="date-tile" aria-hidden="true">${date({ month: "short" })}<strong>${date({ day: "numeric" })}</strong></span>`}
      <span class="booking-info"><strong>${esc(b.name)} · ${esc(b.typeName)}</strong>
      <small>${esc(dateLabel(b.start, zone))} · ${esc(service)}</small></span>
      <span class="status-pill ${!ended && b.status === "confirmed" ? "good" : b.status === "failed" ? "bad" : ""}">${esc(status)}</span>
    </summary>
    ${b.timezone !== zone ? `<p>${t("Guest time", "Hora del invitado")} · ${esc(dateLabel(b.start, b.timezone))} · ${esc(b.timezone)}</p>` : ""}
    <p><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></p>
    ${b.error ? `<div class="notice error"><p>${esc(bookingIssue(b))}</p><small>${t("Diagnostic code", "Código de diagnóstico")}: ${esc(b.error)}</small></div>` : ""}
    ${b.topic ? `<p class="topic">${esc(b.topic)}</p>` : ""}
    ${ended ? "" : bookingActions(b)}<div data-booking-action="${esc(b.id)}"></div>
  </details>`;
}
function renderBookings() {
  clearMovePickers();
  const saved: Settings = JSON.parse(baseline);
  const panel = $("#panel-bookings", app);
  const open = new Set(
    $$<HTMLDetailsElement>("details[open][data-booking]", panel).map(
      (row) => row.dataset.booking,
    ),
  );
  const now = Date.now();
  const upcoming: string[] = [],
    past: string[] = [],
    cancelled: string[] = [];
  for (const b of bookings) {
    const ended = hasEnded(b, now);
    const rows = b.status === "cancelled" ? cancelled : ended ? past : upcoming;
    rows.push(bookingRow(b, saved.timezone, ended));
  }
  const historyDays = saved.pastMeetingDays ?? PAST_MEETING_DAYS[0];
  panel.innerHTML = `<div class="admin-layout"><section class="panel">
    <div class="between bookings-heading"><div><h2>${t("Upcoming meetings", "Próximas reuniones")}</h2><small>${esc(saved.timezone)}</small></div><button class="button" type="button" data-refresh-bookings>${t("Refresh", "Actualizar")}</button></div>
    <div data-booking-error></div>
    ${upcoming.join("") || `<p class="muted">${t("No upcoming meetings.", "No hay reuniones próximas.")}</p>`}
  </section>
  <details class="panel fold" data-past ${panel.querySelector("[data-past][open]") ? "open" : ""}>
    <summary><h2>${t("Past meetings", "Reuniones anteriores")}</h2><small>${t(`Last ${historyDays} days`, `Últimos ${historyDays} días`)} <span class="status-pill">${past.length}</span></small></summary>
    ${past.join("") || `<p>${t("No meetings ended in this period.", "No terminó ninguna reunión en este periodo.")}</p>`}
  </details>
  ${cancelled.length ? `<section class="panel"><h2>${t("Cancelled meetings", "Reuniones canceladas")}</h2>${cancelled.join("")}</section>` : ""}
  </div>`;
  for (const row of $$<HTMLDetailsElement>("[data-booking]", panel))
    if (open.has(row.dataset.booking)) row.open = true;
  $("[data-refresh-bookings]", app).addEventListener(
    "click",
    () => void refreshBookings(),
  );
  $$<HTMLButtonElement>("[data-admin-cancel]", app).forEach((button) =>
    button.addEventListener(
      "click",
      () => void cancelBooking(button.dataset.adminCancel!),
    ),
  );
  $$<HTMLButtonElement>("[data-admin-reschedule]", app).forEach((button) =>
    button.addEventListener("click", () => {
      const b = bookings.find((b) => b.id === button.dataset.adminReschedule)!;
      const target = $(`[data-booking-action="${b.id}"]`, app);
      if (target.querySelector("[data-move-form]")) {
        $<HTMLInputElement>("[name=start]", target).focus();
        return;
      }
      let pending = false;
      const operation = moveRequest();
      target.innerHTML = `<form class="stack" data-move-form><details data-move-options><summary>${t("Choose an available time", "Elegir un horario disponible")}</summary><div data-owner-picker></div></details><label class="field">${t("New start time", "Nuevo horario de inicio")} · ${esc(saved.timezone)}<input type="datetime-local" name="start" value="${localInput(b.start, saved.timezone)}" required></label><p data-move-review role="status"></p><p class="help-text">${t("Calendar conflicts and notice are checked before the change is accepted. You can override the guest change deadline.", "Se comprueban los conflictos y la antelación antes de aceptar el cambio. Puedes modificar la reserva después del plazo del invitado.")}</p>${bookingMessageField()}<button class="button" type="submit">${t("Confirm new time", "Confirmar nuevo horario")}</button><div data-move-error></div></form>`;
      const moveForm = $<HTMLFormElement>("[data-move-form]", target);
      const selected = attachOwnerPicker(moveForm, b, saved);
      $("summary", moveForm).focus();
      moveForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (pending) return;
        const form = event.currentTarget as HTMLFormElement;
        const data = new FormData(form);
        const start = selected();
        if (!start) return;
        const message = String(data.get("message") || "").trim();
        const requestId = operation(start, message);
        pending = true;
        const controls = $$<
          | HTMLButtonElement
          | HTMLInputElement
          | HTMLTextAreaElement
          | HTMLSelectElement
        >(
          "button:enabled, input:enabled, textarea:enabled, select:enabled",
          form,
        );
        controls.forEach((control) => (control.disabled = true));
        form.setAttribute("aria-busy", "true");
        $("[data-move-error]", target).hidden = true;
        try {
          await api.request(`/admin/bookings/${b.id}/reschedule`, {
            method: "POST",
            body: { start, message, requestId },
          });
          await refreshBookings();
        } catch (e) {
          $("[data-move-error]", target).hidden = false;
          showError($("[data-move-error]", target), e);
        } finally {
          pending = false;
          controls.forEach((control) => (control.disabled = false));
          form.removeAttribute("aria-busy");
        }
      });
    }),
  );
}
let bookingRead = 0;
async function refreshBookings() {
  const read = ++bookingRead;
  try {
    const result = (await api.request("/admin/bookings")) as {
      bookings: PublicBooking[];
    };
    if (read !== bookingRead) return;
    bookings = result.bookings;
    renderBookings();
  } catch (e) {
    if (read === bookingRead) showError($("[data-booking-error]", app), e);
  }
}
async function cancelBooking(id: string) {
  const content = document.createElement("div");
  content.innerHTML = bookingMessageField();
  const message = $<HTMLTextAreaElement>("[name=message]", content);
  const confirmed = await confirmAction(
    t("Cancel this booking?", "¿Cancelar esta reserva?"),
    t(
      "A cancellation will be requested. Any existing calendar invitation is updated when the providers confirm. This may take time if a provider’s last result is uncertain.",
      "Se solicitará la cancelación. Las invitaciones existentes se actualizarán cuando los proveedores confirmen. Esto puede tardar si se desconoce el resultado de la última operación.",
    ),
    t("Cancel booking", "Cancelar reserva"),
    {
      content,
      onConfirm: () =>
        api
          .request(`/admin/bookings/${id}/cancel`, {
            method: "POST",
            body: { message: message.value.trim() },
          })
          .then(() => undefined),
    },
  );
  if (confirmed) await refreshBookings();
}

async function save() {
  if (saving || logoUploading) return;
  const invalid = $$<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >("[data-setting]", app).find((input) => !input.checkValidity());
  if (invalid) {
    const panel = invalid.closest("[role=tabpanel]");
    tabs.select(panel?.id.replace("panel-", "") || "settings");
    const details = invalid.closest("details");
    if (details) details.open = true;
    invalid.reportValidity();
    return;
  }
  saving = true;
  dirty();
  $("[data-global-error]", app).textContent = "";
  try {
    const write = (value: Settings, expected: number) =>
      api.request("/admin/settings", {
        method: "PUT",
        body: { settings: value, revision: expected },
      }) as Promise<{ settings: Settings; revision: number }>;
    let result: { settings: Settings; revision: number };
    try {
      result = await write(settings, revision);
    } catch (e) {
      if ((e as { status?: number }).status !== 409) throw e;
      const current = (await api.request("/admin/settings")) as {
        settings: Settings;
        revision: number;
      };
      const merged = mergeSettings(
        JSON.parse(baseline),
        settings,
        current.settings,
      );
      if (!merged) throw e;
      // Retry once with the current revision. Another concurrent write still
      // produces a conflict; never bypass the server's revision check.
      result = await write(merged, current.revision);
    }
    const previous: Settings = JSON.parse(baseline);
    const retentionChanged =
      result.settings.pastMeetingDays !== previous.pastMeetingDays ||
      result.settings.cancelledBookingRetentionDays !==
        previous.cancelledBookingRetentionDays;
    if (retentionChanged) bookings = [];
    weekDraft = [...result.settings.hours];
    settings = result.settings;
    revision = result.revision;
    baseline = JSON.stringify(settings);
    applyBrand(settings);
    rerenderEditor();
    if (retentionChanged) await refreshBookings();
    const state = $("[data-save-state]", app);
    state.setAttribute("role", "status");
    state.textContent = t(
      "Saved. Your booking page is updated.",
      "Guardado. Tu página de reservas está actualizada.",
    );
  } catch (e) {
    const target = $("[data-global-error]", app);
    showError(target, e);
    if ((e as { status?: number }).status === 503)
      target.textContent = t(
        "Your changes weren’t saved because a calendar connection could not be verified. Your edits are still here. Retry, or use Verify connections in Settings for details.",
        "No se guardaron tus cambios porque no se pudo verificar una conexión de calendario. Tus cambios siguen aquí. Inténtalo de nuevo o usa Verificar conexiones en Configuración para ver los detalles.",
      );
    if ((e as { status?: number }).status === 409) {
      target.innerHTML += `<p>${t("Your edits are still on this page. Reload the latest settings to discard them, then apply your changes again.", "Tus cambios siguen en esta página. Recarga la configuración más reciente para descartarlos y luego vuelve a aplicarlos.")}</p><button class="button" data-reload-settings type="button">${t("Reload saved settings", "Recargar configuración guardada")}</button>`;
      $("[data-reload-settings]", target).addEventListener("click", () => {
        if (
          guard.confirmTransition(
            t(
              "Discard these edits and reload?",
              "¿Descartar estos cambios y recargar?",
            ),
          )
        )
          void loadDashboard();
      });
    }
    target.scrollIntoView({ block: "start" });
  } finally {
    saving = false;
    dirty();
  }
}
async function logout(everywhere = false) {
  if (
    !guard.confirmTransition(
      t(
        "Leave without saving your changes?",
        "¿Salir sin guardar los cambios?",
      ),
    )
  )
    return;
  if (
    everywhere &&
    !(await confirmAction(
      t("Sign out everywhere?", "¿Cerrar sesión en todos los dispositivos?"),
      t(
        "This ends all sessions, including this one, and invalidates unused sign-in links. Your calendar connections stay active.",
        "Se cerrarán todas las sesiones, incluida esta, y se anularán los enlaces de acceso sin usar. Tus calendarios seguirán conectados.",
      ),
      t("Sign out everywhere", "Cerrar sesión en todos los dispositivos"),
    ))
  )
    return;
  try {
    await api.request(everywhere ? "/admin/logout-all" : "/admin/logout", {
      method: "POST",
      body: {},
    });
  } catch (e) {
    showError($("[data-global-error]", app), e);
    return;
  }
  clearMovePickers();
  bookingRead++;
  bookings = [];
  baseline = JSON.stringify(settings);
  await login();
}
async function login() {
  app.innerHTML = `<section class="login-wrap"><h1>${t("Welcome back.", "Te damos la bienvenida.")}</h1><p class="muted">${t("Sign in with your owner email. We’ll send a private, single-use sign-in link.", "Inicia sesión con tu correo de administración. Te enviaremos un enlace privado de un solo uso.")}</p><form class="panel stack" data-login><label class="field">${t("Email address", "Correo electrónico")}<input type="email" name="email" autocomplete="email" maxlength="254" required></label><div data-turnstile class="turnstile"></div><div data-login-status></div><button class="button primary" type="submit" data-login-button disabled>${t("Send sign-in link", "Enviar enlace de acceso")}</button></form></section>`;
  setBusy(false);
  config ||= (await api.request("/config")) as Config;
  applyBrand(config.settings);
  challenge = await mountTurnstile(
    $("[data-turnstile]", app),
    config.turnstileSiteKey,
    "admin_login",
    (value) => {
      token = value;
      $<HTMLButtonElement>("[data-login-button]", app).disabled = !value;
    },
  );
  $<HTMLFormElement>("[data-login]", app).addEventListener(
    "submit",
    async (event) => {
      event.preventDefault();
      const form = event.currentTarget as HTMLFormElement;
      const button = $<HTMLButtonElement>("[data-login-button]", app);
      button.disabled = true;
      try {
        await api.request("/admin/login", {
          method: "POST",
          body: {
            email: String(new FormData(form).get("email")),
            turnstile: token,
          },
        });
        const status = $("[data-login-status]", app);
        status.className = "notice success";
        status.setAttribute("role", "status");
        status.textContent = t(
          "Check the owner inbox and spam folder for a recent link. If none arrives, wait 15 minutes before trying again.",
          "Busca un enlace reciente en la bandeja de entrada y en el correo no deseado de la cuenta de administración. Si no llega, espera 15 minutos antes de volver a intentarlo.",
        );
      } catch (e) {
        showError($("[data-login-status]", app), e);
      } finally {
        challenge?.reset();
      }
    },
  );
}
async function loadDashboard() {
  bookingRead++;
  const result = (await api.request("/admin/settings")) as {
    settings: Settings;
    revision: number;
  };
  weekDraft = [...result.settings.hours];
  settings = result.settings;
  settings.locations.forEach((location) => {
    location.instructions ??= { en: "", es: "" };
  });
  revision = result.revision;
  baseline = JSON.stringify(settings);
  applyBrand(settings);
  const results = await Promise.allSettled([
    api.request("/admin/connections"),
    api.request("/admin/bookings"),
  ]);
  connections =
    results[0].status === "fulfilled"
      ? (results[0].value as Connections)
      : {
          google: { connected: false },
          icloud: { connected: false },
          zoom: { connected: false },
          ready: false,
          calendars: [],
          issues: ["connection_unavailable"],
        };
  bookings =
    results[1].status === "fulfilled"
      ? (results[1].value as { bookings: PublicBooking[] }).bookings
      : [];
  render();
  if (results[1].status === "rejected")
    showError($("[data-booking-error]", app), results[1].reason);
}
async function boot() {
  try {
    const fragment = new URLSearchParams(location.hash.slice(1));
    const loginToken = fragment.get("login");
    if (loginToken) {
      history.replaceState(null, "", location.pathname + location.search);
      syncLanguageLink();
      await api.request("/admin/consume", {
        method: "POST",
        body: { token: loginToken },
      });
    }
    const session = (await api.request("/admin/session")) as {
      authenticated: boolean;
    };
    if (session.authenticated) await loadDashboard();
    else await login();
  } catch (e) {
    app.innerHTML = `<section class="login-wrap"><h1>${t("Let’s try that again.", "Intentémoslo de nuevo.")}</h1><p class="notice error">${esc(errorText(e))}</p><a class="button" href="${prefix}/admin/">${t("Return to sign in", "Volver al inicio de sesión")}</a></section>`;
    setBusy(false);
  }
}
void boot();

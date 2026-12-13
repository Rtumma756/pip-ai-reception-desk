/* ---------- Storage robustness (comprehensive-QA fix round) ----------
   D-C1: every persisted store is validated/normalised on load.
   A record missing a required field (or with a wrong-typed one, or
   an unknown kind/status) is dropped — never repaired into
   fabricated clinical/admin/consent state. A wrong-typed OPTIONAL
   field is stripped, keeping the surviving record. Records that
   are already valid pass through untouched (same object, extra
   fields preserved), so healthy stores keep byte-for-byte
   semantics. A store whose overall shape is wrong falls back to
   its seed/demo state in the loader, as before.
   D-C2: storage writes that fail (quota / denied) are caught by
   the savers and reported once here; the in-memory flow continues
   and the Command Center shows an honest save-failed note.
   Diagnostics are console.warn, once per store — never an error
   storm, never a blank page. Simulated demo, localStorage only. */

export type RawRecord = Record<string, unknown>;

export const isRecord = (v: unknown): v is RawRecord =>
  !!v && typeof v === "object" && !Array.isArray(v);

const warned = new Set<string>();

/* One clear diagnostic per store per page load when incomplete
   saved records had to be ignored so the app could load safely. */
export function noteIgnored(store: string, count: number): void {
  if (count <= 0 || warned.has(store)) return;
  warned.add(store);
  console.warn(
    `PIP demo: ${count} incomplete saved record(s) in ${store} were ` +
      `ignored so the app can load safely. Valid records were kept.`,
  );
}

export const SAVE_FAILED_EVENT = "pip-storage-save-failed";
let saveFailed = false;
export const storageSaveFailed = (): boolean => saveFailed;

/* A data-store write failed (quota/denied). Warn once and tell the
   UI so it can show the honest in-product note; callers keep the
   in-memory state, so the call/board flow never breaks. */
export function noteSaveFailed(): void {
  if (!saveFailed) {
    saveFailed = true;
    console.warn(
      "PIP demo: saving to this browser failed (storage full or " +
        "blocked). The demo keeps working in memory, but changes " +
        "may not survive a reload.",
    );
  }
  try {
    window.dispatchEvent(new Event(SAVE_FAILED_EVENT));
  } catch {
    /* No window (server render) — the flag still records it. */
  }
}

/* Optional-field kinds: a primitive type, "strings" (string array,
   non-strings filtered out), or an allow-list of enum values (put
   null in the list where null is a real value, e.g. feeFlag). */
type OptKind =
  | "string" | "number" | "boolean" | "strings"
  | readonly (string | null)[];

/* Validate one stored record. Required fields must be strings
   (id must be non-empty); required enums must be in their
   allow-list; optional fields with the wrong type are stripped.
   Returns the original object when nothing had to change. */
export function cleanRecord<T>(
  v: unknown,
  required: readonly string[],
  optional: Record<string, OptKind> = {},
  enums: Record<string, readonly string[]> = {},
): T | null {
  if (!isRecord(v)) return null;
  for (const f of required) {
    if (typeof v[f] !== "string") return null;
    if (f === "id" && !(v[f] as string).trim()) return null;
  }
  for (const [f, allowed] of Object.entries(enums)) {
    if (typeof v[f] !== "string" || !allowed.includes(v[f] as string))
      return null;
  }
  let out: RawRecord | null = null;
  const strip = (f: string) => {
    if (!out) out = { ...v };
    delete out[f];
  };
  for (const [f, kind] of Object.entries(optional)) {
    if (!(f in v) || v[f] === undefined) continue;
    const val = v[f];
    if (Array.isArray(kind)) {
      if (!((typeof val === "string" || val === null) && kind.includes(val)))
        strip(f);
    } else if (kind === "strings") {
      if (!Array.isArray(val)) strip(f);
      else if (val.some((s) => typeof s !== "string")) {
        if (!out) out = { ...v };
        out[f] = val.filter((s) => typeof s === "string");
      }
    } else if (
      typeof val !== kind ||
      (kind === "number" && !Number.isFinite(val as number))
    ) {
      strip(f);
    }
  }
  return (out ?? v) as T;
}

/* Validate a stored list, dropping records the cleaner rejects.
   Non-array input yields an empty list; loaders that must fall
   back to seed state check array-ness themselves first. */
export function cleanList<T>(
  v: unknown,
  clean: (x: unknown) => T | null,
): T[] {
  if (!Array.isArray(v)) return [];
  const out: T[] = [];
  for (const item of v) {
    const c = clean(item);
    if (c !== null) out.push(c);
  }
  return out;
}

/* D-W4: duplicate ids in a stored list (tamper / partial write)
   collapse to the last copy — the same winner the ticket store
   and the two-tab merge pick — so board summaries never
   double-count one record. */
export function dedupeById<T extends { id: string }>(list: T[]): T[] {
  const byId = new Map<string, T>();
  for (const r of list) byId.set(r.id, r);
  return [...byId.values()];
}

/* A store sequence counter that can never re-mint an existing id:
   the stored value when sane, at least the seed floor, and at
   least the largest numeric id suffix already present. D-W1:
   counters are capped to a sane range — a tampered huge value
   (or huge id suffix) is ignored rather than minting a malformed
   exponential-notation id like `adm-1e+21`. */
const SEQ_MAX = 999_999_999;
export function safeSeq(v: unknown, ids: Iterable<string>): number {
  let seq =
    typeof v === "number" && Number.isFinite(v) ? Math.floor(v) : 100;
  if (seq > SEQ_MAX) seq = 100;
  seq = Math.max(seq, 100);
  for (const id of ids) {
    const m = /-(\d{1,9})$/.exec(id);
    if (m) seq = Math.max(seq, Number(m[1]));
  }
  return Math.min(seq, SEQ_MAX);
}

/* Lifecycle store shape (structural — the record types live in
   app/lifecycle.tsx, which is at its per-file size cap). */
export type LifecycleLike = {
  appointments: { id: string }[];
  waitlist: { id: string }[];
  offers: { id: string }[];
  reminders: { id: string }[];
  seq: number;
  resetIgnoredTicketIds?: string[];
};

/* Parse + validate the appointment lifecycle store. Incomplete
   appointments/waitlist/offers/reminders are dropped (no booking
   state is fabricated), wrong-typed optional fields stripped,
   valid records untouched. A wrong-shaped store reseeds; a
   wrong-typed offers/reminders list keeps only its survivors; a
   store from before reminders existed gains the seed reminders,
   as the old spread-merge loader did. */
export function parseLifecycleStore<T extends LifecycleLike>(
  raw: string | null,
  seed: () => T,
): T {
  if (raw === null) return seed(); /* D-W6 audit: "" reseeds via parse failure below */
  let p: unknown;
  try {
    p = JSON.parse(raw);
  } catch {
    return seed();
  }
  if (!isRecord(p) || !Array.isArray(p.appointments)
      || !Array.isArray(p.waitlist)) return seed();
  const strOrNull = (x: unknown, f: string) =>
    isRecord(x) && (typeof x[f] === "string" || x[f] === null);
  const appointments = dedupeById(cleanList(p.appointments, (x) =>
    strOrNull(x, "patient") ? cleanRecord<RawRecord & { id: string }>(x,
      ["id", "slotLabel", "day", "provider", "source"],
      { note: "string", barrier: "string", followUp: "string",
        ticketId: "string", ticketRefs: "number" },
      { part: ["morning", "afternoon"],
        status: ["open", "booked", "confirmed", "cancelled",
                 "no-show", "checked-in-late"] }) : null));
  const waitlist = dedupeById(cleanList(p.waitlist, (x) =>
    strOrNull(x, "laterLabel") && strOrNull(x, "laterApptId")
      && isRecord(x) && typeof x.seq === "number"
      && Number.isFinite(x.seq)
      ? cleanRecord<RawRecord & { id: string }>(x, ["id", "patient", "preference"],
          { ticketId: "string" },
          { status: ["waiting", "accepted", "left", "closed"] })
      : null));
  const offers = dedupeById(cleanList(p.offers, (x) =>
    cleanRecord<RawRecord & { id: string }>(x, ["id", "apptId", "slotLabel", "waitId", "patient"],
      { ticketId: "string" },
      { status: ["pending", "accepted", "declined", "expired", "closed"] })));
  const reminders = "reminders" in p
    ? dedupeById(cleanList(p.reminders, (x) =>
        cleanRecord<RawRecord & { id: string }>(x, ["id", "apptId", "patient", "slotLabel"],
          { ticketId: "string" },
          { status: ["pending", "confirmed", "cancelled",
                     "rescheduled", "closed"] })))
    : seed().reminders;
  const dropped = p.appointments.length - appointments.length
    + p.waitlist.length - waitlist.length
    + (Array.isArray(p.offers) ? p.offers.length - offers.length : 0)
    + (Array.isArray(p.reminders) ? p.reminders.length - reminders.length : 0);
  noteIgnored("the appointment lifecycle store", dropped);
  const store = {
    appointments, waitlist, offers, reminders,
    seq: safeSeq(p.seq, [...appointments, ...waitlist, ...offers,
      ...reminders].map((r) => (r as { id: string }).id)),
  } as unknown as T;
  if (Array.isArray(p.resetIgnoredTicketIds))
    store.resetIgnoredTicketIds = p.resetIgnoredTicketIds
      .filter((x): x is string => typeof x === "string");
  return store;
}

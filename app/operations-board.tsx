"use client";

/* Phase 13 operations section UI (staff queues), split from
   app/operations.tsx before growing past the per-file deploy cap.
   Store, transitions and the in-call overlay live there; this
   module renders the queues and labelled simulated staff actions.
   See docs/PHASE13.md. */

import { useEffect, useState, type ReactNode } from "react";

import {
  loadTickets,
  mergeWriteTickets,
  torontoSlotLabel,
  torontoTime,
  type OperationsSummary,
  type SavedTicket,
  type TicketEvent,
} from "./business";
import {
  OPS_STORE_KEY,
  VOICEMAIL_GREETING_LINE,
  approveMassBatch,
  ensureOpsTicket as ensureTicket,
  isOpsOpen as isOpen,
  loadOps,
  opsEvent as ev,
  opsSummary,
  patchOpsTicket as patchTicket,
  respondMass,
  saveOps,
  seedOps,
  type OpsKind,
  type OpsRecord,
  type OpsStore,
} from "./operations";

/* ---------- section UI ------------------------------------------- */
export function OperationsSection({
  tickets, setTickets, tick, onSummary, onSelectTicket,
}: {
  tickets: SavedTicket[];
  setTickets: (t: SavedTicket[]) => void;
  tick: number;
  onSummary: (s: OperationsSummary) => void;
  onSelectTicket: (id: string) => void;
}) {
  const [store, setStore] = useState<OpsStore>(() => seedOps());
  const [notice, setNotice] = useState<string | null>(null);
  const reload = () => setStore(loadOps());
  useEffect(() => { queueMicrotask(reload); }, [tick, tickets]);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === OPS_STORE_KEY) reload();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    onSummary(opsSummary(store));
    (window as unknown as { __pipOps?: () => OpsStore }).__pipOps = () => store;
  }, [store, onSummary]);

  const commit = (fn: (s: OpsStore, t: SavedTicket[]) => string | null) => {
    const s = loadOps();
    const t = loadTickets();
    const msg = fn(s, t);
    saveOps(s);
    setStore(s);
    setTickets(mergeWriteTickets(t));
    if (msg) setNotice(msg);
  };

  const summary = opsSummary(store);
  const byKind = (k: OpsKind) => store.records.filter((r) => r.kind === k);
  const voicemails = [...byKind("voicemail")].sort(
    (a, b) => Number(b.redFlag ?? false) - Number(a.redFlag ?? false));
  const mass = byKind("mass-reschedule");
  const massDone = mass.filter((r) => !isOpen(r)).length;

  /* Staff actions — simulated human actions, labelled. Guards make
     double-taps and stale clicks no-ops in words. */
  const closeRecord = (
    t: SavedTicket[], r: OpsRecord,
    state: string, outcome: string, event: TicketEvent,
  ): string => {
    r.state = state;
    r.closed = true;
    const ticketId = ensureTicket(r, t);
    patchTicket(t, ticketId, {
      status: "Resolved", staffStatus: undefined, needsHuman: false,
      opsState: r.state, outcome,
    }, event);
    return `${r.patient}: ${state.charAt(0).toLowerCase()}${state.slice(1)} Ticket ${ticketId} updated.`;
  };
  const openRecord = (
    t: SavedTicket[], r: OpsRecord, state: string,
    outcome: string, event: TicketEvent,
    extra?: Partial<SavedTicket>,
  ): string => {
    r.state = state;
    const ticketId = ensureTicket(r, t);
    patchTicket(t, ticketId, {
      needsHuman: true, opsState: r.state, outcome, ...extra,
    }, event);
    return `${r.patient}: ${state.charAt(0).toLowerCase()}${state.slice(1)} Ticket ${ticketId} updated.`;
  };
  const find = (s: OpsStore, id: string) => s.records.find((x) => x.id === id);

  const holdAction = (id: string, kind: "reached" | "callback" | "noanswer") =>
    commit((s, t) => {
      const r = find(s, id);
      if (!r || !isOpen(r)) return "That hold record was already closed — no change made.";
      if (kind === "noanswer") {
        if (r.state.startsWith("No answer"))
          return "A retry callback is already queued for that caller (simulated) — no change made.";
        return openRecord(t, r,
          "No answer — retry callback queued (simulated)",
          "Staff callback got no answer — retry queued; callback-when-free promise still kept in the staff queue (simulated)",
          ev("callback-when-free", "No answer — retry callback queued (simulated)", r.detail));
      }
      return closeRecord(t, r,
        kind === "reached"
          ? "Caller reached — hold complete (simulated)"
          : "Callback when free completed by staff (simulated)",
        kind === "reached"
          ? "Caller reached from virtual hold by staff (simulated — no real call was placed)"
          : "Callback-when-free promise kept by staff (simulated — no real call was placed)",
        ev("callback-when-free",
          kind === "reached" ? "Caller reached — hold complete (simulated)"
            : "Callback when free completed (simulated)", r.detail));
    });

  const vmAction = (id: string, kind: "schedule" | "complete") =>
    commit((s, t) => {
      const r = find(s, id);
      if (!r || !isOpen(r)) return "That voicemail was already closed — no change made.";
      if (kind === "schedule") {
        if (r.state.startsWith("Voicemail callback scheduled"))
          return "A callback is already scheduled for that voicemail (simulated) — no duplicate scheduled.";
        const slot = torontoSlotLabel(new Date(), 1, 10, "morning");
        return openRecord(t, r,
          `Voicemail callback scheduled — ${slot} (simulated)`,
          `Voicemail callback scheduled on this ticket — ${torontoTime(slot)}; safe-to-leave-message: ${r.safeToLeave ? "yes" : "no — only say the clinic called"} (simulated)`,
          ev("voicemail-callback", "Voicemail callback scheduled (simulated)", `${slot} · ${r.detail}`),
          { status: "Scheduled", staffStatus: "Scheduled",
            callback: `Callback scheduled — ${torontoTime(slot)}`,
            callbackAt: slot,
            callbackPurpose: `Voicemail callback — ${r.category ?? "message"}` });
      }
      return closeRecord(t, r,
        r.redFlag
          ? "Urgent callback completed by staff (simulated)"
          : "Voicemail callback completed by staff (simulated)",
        `Staff callback completed — safe-to-leave-message honoured (${r.safeToLeave ? "detailed message allowed" : "only said the clinic called"}); no real call was placed (simulated)`,
        ev("voicemail-callback", "Voicemail callback completed by staff (simulated)", r.detail));
    });

  const massStaffClose = (id: string) =>
    commit((s, t) => {
      const r = find(s, id);
      if (!r || !isOpen(r)) return "That schedule-change record was already closed — no change made.";
      if (r.state.startsWith("Awaiting staff approval") || r.state.startsWith("Offer sent"))
        return "That patient hasn't responded yet — nobody is closed out without a choice (simulated).";
      const state = r.state.startsWith("Waitlist")
        ? "Waitlist offer made by staff (simulated)"
        : "Staff callback completed after schedule change (simulated)";
      return closeRecord(t, r, state,
        `${state} — the patient always had a choice; nobody was silently cancelled (simulated)`,
        ev("mass-reschedule-outcome", state, r.detail));
    });

  const complaintAction = (id: string, kind: "callback" | "review") =>
    commit((s, t) => {
      const r = find(s, id);
      if (!r || !isOpen(r)) return "That complaint/feedback item was already closed — no change made.";
      if (kind === "callback") {
        if (r.state.startsWith("Manager callback completed"))
          return "The manager callback was already completed (simulated) — no change made.";
        return openRecord(t, r,
          "Manager callback completed — review pending (simulated)",
          "Manager callback completed by a person — recorded by PIP; no admission was made and the review outcome is never stated by PIP (simulated)",
          ev("complaint-reviewed", "Manager callback completed (simulated)", r.detail));
      }
      const feedback = r.category === "Positive feedback";
      return closeRecord(t, r,
        feedback ? "Feedback reviewed by manager (simulated)"
          : "Complaint reviewed by manager (simulated)",
        feedback
          ? "Positive feedback reviewed by the manager and passed to the team (simulated)"
          : "Complaint reviewed by a person — recorded by PIP; the outcome is the manager's to share, never stated by PIP (simulated)",
        ev("complaint-reviewed",
          feedback ? "Feedback reviewed by manager (simulated)"
            : "Complaint reviewed by manager (simulated)", r.detail));
    });

  const simpleClose = (id: string, state: string, outcome: string, type: string) =>
    commit((s, t) => {
      const r = find(s, id);
      if (!r || !isOpen(r)) return "That record was already closed — no change made.";
      return closeRecord(t, r, state, outcome, ev(type, state, r.detail));
    });

  const consentAction = (id: string, kind: "confirm" | "revoke") =>
    commit((s, t) => {
      const c = s.consents.find((x) => x.id === id);
      if (!c) return "That consent record was not found (simulated).";
      if (kind === "confirm") {
        if (c.status !== "pending")
          return `That consent is already ${c.status} (simulated) — no change made.`;
        c.status = "active";
        const r = s.records.find((x) => x.kind === "proxy" &&
          x.patient === c.patient && x.state.startsWith("Consent capture") && isOpen(x));
        if (r) {
          closeRecord(t, r,
            "Consent confirmed with patient by staff — active (simulated)",
            `Consent confirmed with ${c.patient} by staff — ${c.caregiver} may now help within scope: ${c.scope} (simulated)`,
            ev("consent-recorded", "Consent confirmed by staff — active (simulated)", r.detail));
        }
        return `Consent for ${c.patient} confirmed by staff (simulated) — ${c.caregiver} is now active within scope: ${c.scope}.`;
      }
      if (c.status === "revoked")
        return "That consent was already revoked (simulated) — revocation honoured, no change made.";
      c.status = "revoked";
      return `Consent for ${c.patient} revoked (simulated staff action) — honoured immediately: message-taking only from now on.`;
    });

  const row = (r: OpsRecord, actions: ReactNode) => (
    <li key={r.id} className="lifecycle-row">
      <span className="live-conv-main">
        <b>{r.patient} — {r.detail}</b>
        <small>
          {r.state} · Queue: {r.queue} · {r.turnaround}
          {r.age ? ` · ${r.age}` : ""} · {r.source}
          {r.ticketId ? (
            <> · <button type="button" className="ctl" onClick={() => onSelectTicket(r.ticketId as string)}
              aria-label={`Open ticket ${r.ticketId} for ${r.patient}`}>Ticket {r.ticketId}</button></>
          ) : " · No ticket yet — filed when staff act"}
        </small>
      </span>
      {isOpen(r) && actions ? <span className="lifecycle-actions">{actions}</span> : null}
    </li>
  );
  const btn = (label: string, aria: string, onClick: () => void) => (
    <button type="button" className="chip" aria-label={aria} onClick={onClick}>{label}</button>
  );
  const empty = (what: string) => (
    <p className="cc-empty">No {what} yet — take one on the simulated call above: &ldquo;Queue, messages &amp; preferences&rdquo;.</p>
  );
  const panel = (label: string, title: string, sub: string, body: ReactNode) => (
    <div className="cc-panel" aria-label={label}>
      <h4>{title}</h4>
      <p className="cc-sub">{sub}</p>
      {body}
    </div>
  );

  return (
    <section className="tickets" id="operations"
      aria-label="Call-center operations queues — simulated">
      <div className="tickets-head">
        <div>
          <p className="eyebrow">Call-center operations · Simulated</p>
          <h3>Queue, voicemail, schedule changes — nobody dropped, nobody silently cancelled.</h3>
          <p className="tickets-sub">
            Simulated overflow hold with a callback-when-free promise,
            a voicemail inbox with red-flag jump, a provider
            schedule-change board where staff approve the batch and
            every patient chooses, complaints to the manager queue
            with no admission wording, non-patient and caregiver
            consent gates, and language/accessibility preferences as
            staff tasks. No real telephony, voicemail, interpreter,
            TTY/relay or ASL service exists in this demo — PIP does
            not interpret and provides no relay service. Seeded
            people and values are synthetic samples.
          </p>
          <p className="tickets-sub" role="status">
            {summary.hold} in virtual hold / awaiting callback when free ·{" "}
            {summary.voicemail} voicemail{summary.voicemail === 1 ? "" : "s"} awaiting callback ·{" "}
            {summary.massReschedule} schedule-change offer{summary.massReschedule === 1 ? "" : "s"} awaiting approval/response ·{" "}
            {summary.complaints} complaint/feedback in the manager queue ·{" "}
            {summary.nonPatient} non-patient message{summary.nonPatient === 1 ? "" : "s"} open ·{" "}
            {summary.proxy} caregiver/proxy item{summary.proxy === 1 ? "" : "s"} open ·{" "}
            {summary.language} language/interpreter task{summary.language === 1 ? "" : "s"} open ·{" "}
            {summary.accessibility} accessibility task{summary.accessibility === 1 ? "" : "s"} open (simulated).
          </p>
          {notice ? <p className="ticket-hint" role="status">{notice}</p> : null}
        </div>
      </div>

      <div className="lifecycle-grid">
        {panel("Overflow queue and virtual hold (simulated)",
          "Overflow queue & virtual hold (simulated)",
          "Emergency screen first, honest simulated position and wait, callback-when-free promise kept in this staff queue. Callers are never trapped.",
          byKind("hold").length === 0 ? empty("hold queue places") : (
            <ul className="live-conv-list">
              {byKind("hold").map((r) => row(r, <>
                {btn("Caller reached — hold complete (simulated)", `Caller reached hold complete for ${r.patient} simulated`, () => holdAction(r.id, "reached"))}
                {btn("Callback when free completed (simulated)", `Callback when free completed for ${r.patient} simulated`, () => holdAction(r.id, "callback"))}
                {btn("No answer — retry callback (simulated)", `No answer retry callback for ${r.patient} simulated`, () => holdAction(r.id, "noanswer"))}
              </>))}
            </ul>
          ))}

        {panel("Voicemail inbox (simulated)",
          "Voicemail inbox (simulated)",
          `Greeting: "${VOICEMAIL_GREETING_LINE}" Red-flag messages jump to the top for a human immediately — PIP does not assess them. Safe-to-leave-message choices are honoured.`,
          voicemails.length === 0 ? empty("voicemails") : (
            <ul className="live-conv-list">
              {voicemails.map((r) => row(r, <>
                {btn("Schedule callback (simulated)", `Schedule voicemail callback for ${r.patient} simulated`, () => vmAction(r.id, "schedule"))}
                {btn(r.redFlag ? "Urgent callback by staff (simulated)" : "Callback completed by staff (simulated)",
                  `Voicemail callback completed for ${r.patient} simulated`, () => vmAction(r.id, "complete"))}
              </>))}
            </ul>
          ))}

        {panel("Provider schedule-change board (simulated)",
          `Provider schedule change — ${store.batch.provider}, ${store.batch.day} clinic unavailable (simulated)`,
          `Staff approve the batch before any offer goes out. Every affected patient chooses rebook, waitlist or callback — nobody is left "cancelled, unknown". ${massDone} of ${mass.length} outcomes recorded${store.batch.approved ? " · batch approved by staff (simulated)" : " · batch awaiting staff approval"}.`,
          <>
            {!store.batch.approved ? (
              <p className="lifecycle-actions">
                {btn("Approve batch & send offers (simulated)", "Approve schedule-change batch and send offers simulated",
                  () => commit((s, t) => approveMassBatch(s, t)))}
              </p>
            ) : null}
            <ul className="live-conv-list">
              {mass.map((r) => row(r, r.state.startsWith("Offer sent") ? <>
                {btn("Simulated patient response: accept offered time", `Simulated patient response accept offered time ${r.patient}`, () => commit((s, t) => respondMass(s, t, r.id, "accept")))}
                {btn("Simulated patient response: join waitlist", `Simulated patient response join waitlist ${r.patient}`, () => commit((s, t) => respondMass(s, t, r.id, "waitlist")))}
                {btn("Simulated patient response: request callback", `Simulated patient response request callback ${r.patient}`, () => commit((s, t) => respondMass(s, t, r.id, "callback")))}
                {btn("Simulated patient response: decline offer", `Simulated patient response decline offer ${r.patient}`, () => commit((s, t) => respondMass(s, t, r.id, "decline")))}
              </> : (r.state.startsWith("Waitlist") || r.state.startsWith("Callback requested") || r.state.startsWith("Declined offer"))
                ? btn(r.state.startsWith("Waitlist")
                    ? "Waitlist offer made by staff (simulated)"
                    : "Staff callback completed (simulated)",
                  `Staff follow-up completed for ${r.patient} simulated`, () => massStaffClose(r.id))
                : null))}
            </ul>
          </>)}

        {panel("Complaints and feedback manager queue (simulated)",
          "Complaints & feedback — manager queue (simulated)",
          "Empathetic intake, service / care / safety categories, manager callback promise, CPSO information given neutrally. No admission or liability wording; urgent safety goes to a human immediately.",
          byKind("complaint").length === 0 ? empty("complaints or feedback") : (
            <ul className="live-conv-list">
              {byKind("complaint").map((r) => row(r, <>
                {r.category !== "Positive feedback"
                  ? btn("Manager callback completed (simulated)", `Manager callback completed for ${r.patient} simulated`, () => complaintAction(r.id, "callback")) : null}
                {btn(r.category === "Positive feedback"
                    ? "Feedback reviewed by manager (simulated)"
                    : "Complaint reviewed by manager (simulated)",
                  `Manager review completed for ${r.patient} simulated`, () => complaintAction(r.id, "review"))}
              </>))}
            </ul>
          ))}

        {panel("Non-patient callers (simulated)",
          "Non-patient callers (simulated)",
          "Wrong number, vendor, solicitor, insurer/lawyer/employer consent gate, other clinic/lab circle-of-care. No patient information is shared with non-patients.",
          byKind("non-patient").length === 0 ? empty("non-patient messages") : (
            <ul className="live-conv-list">
              {byKind("non-patient").map((r) => row(r,
                btn(r.queue.startsWith("Privacy")
                    ? "Privacy review completed by staff (simulated)"
                    : r.queue.startsWith("Circle")
                      ? "Circle-of-care verified by staff (simulated)"
                      : "Office follow-up completed (simulated)",
                  `Non-patient follow-up completed for ${r.patient} simulated`,
                  () => simpleClose(r.id,
                    r.queue.startsWith("Privacy")
                      ? "Privacy review completed by staff (simulated)"
                      : r.queue.startsWith("Circle")
                        ? "Circle-of-care verified by staff — message passed on (simulated)"
                        : "Office follow-up completed (simulated)",
                    "Staff follow-up completed — disclosure, if any, was a staff decision never stated by PIP; no patient information was shared by PIP (simulated)",
                    "nonpatient-message"))))}
            </ul>
          ))}

        {panel("Caregiver and proxy consent (simulated)",
          "Caregiver / proxy & consent records (simulated)",
          "No disclosure or changes for another person without recorded consent on file. Absent or revoked consent means message-taking only + staff review. Scope is honoured, and the caller must verify as the named caregiver (name + synthetic caregiver code) before appointment help.",
          <>
            {byKind("proxy").length === 0 ? empty("caregiver items") : (
              <ul className="live-conv-list">
                {byKind("proxy").map((r) => row(r,
                  r.state.startsWith("Consent capture") ? null
                    : btn("Staff review completed (simulated)", `Proxy staff review completed for ${r.patient} simulated`,
                      () => simpleClose(r.id,
                        "Proxy staff review completed (simulated)",
                        "Staff review completed — nothing was disclosed or changed without recorded consent on file (simulated)",
                        "proxy-message"))))}
              </ul>
            )}
            {store.consents.length === 0 ? (
              <p className="cc-empty">No consent records on file — message-taking only + staff review for every patient (simulated).</p>
            ) : null}
            <ul className="live-conv-list" aria-label="Consent records (simulated)">
              {store.consents.map((c) => (
                <li key={c.id} className="lifecycle-row">
                  <span className="live-conv-main">
                    <b>Consent: {c.patient} → {c.caregiver}</b>
                    <small>Scope: {c.scope} · Status: {c.status} · {c.source}{c.caregiverCode ? ` · Synthetic caregiver code ${c.caregiverCode} (sample — caregiver states name + code, verified before appointment help)` : ""}</small>
                  </span>
                  {c.status !== "revoked" ? (
                    <span className="lifecycle-actions">
                      {c.status === "pending"
                        ? btn("Consent confirmed with patient by staff (simulated)",
                            `Confirm consent for ${c.patient} simulated`, () => consentAction(c.id, "confirm"))
                        : null}
                      {btn("Revoke consent (simulated staff action)",
                        `Revoke consent for ${c.patient} simulated`, () => consentAction(c.id, "revoke"))}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </>)}

        {panel("Language and interpreter preferences (simulated)",
          "Language & interpreter booking (simulated)",
          "Preference capture + human interpreter booking task. PIP does not interpret. Preferences stay on file after the task closes.",
          <>
            {byKind("language").length === 0 ? empty("language tasks") : (
              <ul className="live-conv-list">
                {byKind("language").map((r) => row(r,
                  btn(r.state.startsWith("Interpreter")
                      ? "Interpreter booked by staff (simulated)"
                      : "Preference noted by staff (simulated)",
                    `Language task completed for ${r.patient} simulated`,
                    () => simpleClose(r.id,
                      r.state.startsWith("Interpreter")
                        ? "Interpreter booked by staff (simulated)"
                        : "Language preference noted by staff (simulated)",
                      "Human interpreter booked / preference noted by staff — PIP does not interpret; preference stays on file (simulated)",
                      "language-preference"))))}
              </ul>
            )}
            <ul className="live-conv-list" aria-label="Language preferences on file (simulated)">
              {store.preferences.filter((x) => x.language).map((x) => (
                <li key={x.patient} className="lifecycle-row">
                  <span className="live-conv-main">
                    <b>{x.patient} — language preference on file: {x.language}</b>
                    <small>{x.interpreter} · PIP does not interpret (simulated)</small>
                  </span>
                </li>
              ))}
            </ul>
          </>)}

        {panel("Accessibility preferences (simulated)",
          "Accessibility preferences (simulated)",
          "Large print, plain language, TTY/relay note, support person — preference capture + staff format/support task. PIP provides no TTY/relay/ASL service.",
          <>
            {byKind("accessibility").length === 0 ? empty("accessibility tasks") : (
              <ul className="live-conv-list">
                {byKind("accessibility").map((r) => row(r,
                  btn("Format/support arranged by staff (simulated)",
                    `Accessibility format arranged for ${r.patient} simulated`,
                    () => simpleClose(r.id,
                      "Format/support arranged by staff (simulated)",
                      "Format/support arranged by staff — preference stays on file; PIP provides no TTY/relay/ASL service (simulated)",
                      "accessibility-preference"))))}
              </ul>
            )}
            <ul className="live-conv-list" aria-label="Accessibility preferences on file (simulated)">
              {store.preferences.filter((x) => x.accessibility).map((x) => (
                <li key={x.patient} className="lifecycle-row">
                  <span className="live-conv-main">
                    <b>{x.patient} — accessibility preference on file: {x.accessibility}</b>
                    <small>{x.supportPerson} · Staff arrange format/support (simulated)</small>
                  </span>
                </li>
              ))}
            </ul>
          </>)}
      </div>
      <p className="demo-fineprint">
        Simulated demo — synthetic data only. PIP keeps queue,
        voicemail, schedule-change, complaint, consent and
        preference promises on tickets for staff; it places no real
        calls, interprets nothing, and provides no TTY/relay/ASL
        service.
      </p>
    </section>
  );
}

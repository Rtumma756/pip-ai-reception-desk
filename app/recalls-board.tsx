"use client";

/* Phase 14 front-desk section UI (recall campaign, check-in /
   waiting room, check-out queues), split from app/recalls.tsx
   before growing past the per-file deploy cap. Store, transitions
   and the in-call overlay live there; this module renders the
   queues and labelled simulated staff actions. See
   docs/PHASE14.md. */

import { useEffect, useState, type ReactNode } from "react";

import {
  loadTickets,
  mergeWriteTickets,
  type BusinessProfile,
  type FrontDeskSummary,
  type SavedTicket,
} from "./business";
import {
  FRONT_STORE_KEY,
  checkInStaff,
  checkOutStaff,
  frontFeeText,
  frontSummary,
  isFrontOpen,
  loadFront,
  respondRecall,
  saveFront,
  seedFront,
  sendAllRecallOutreach,
  sendRecallOutreach,
  type FrontKind,
  type FrontRecord,
  type FrontStore,
} from "./recalls";

export function FrontDeskSection({
  tickets, setTickets, tick, onSummary, onSelectTicket, profile,
}: {
  tickets: SavedTicket[];
  setTickets: (t: SavedTicket[]) => void;
  tick: number;
  onSummary: (s: FrontDeskSummary) => void;
  onSelectTicket: (id: string) => void;
  profile: BusinessProfile;
}) {
  const [store, setStore] = useState<FrontStore>(() => seedFront());
  const [notice, setNotice] = useState<string | null>(null);
  const reload = () => setStore(loadFront());
  useEffect(() => { queueMicrotask(reload); }, [tick, tickets]);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === FRONT_STORE_KEY) reload();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    onSummary(frontSummary(store));
    (window as unknown as { __pipFront?: () => FrontStore }).__pipFront = () => store;
  }, [store, onSummary]);

  const commit = (fn: (s: FrontStore, t: SavedTicket[]) => string | null) => {
    const s = loadFront();
    const t = loadTickets();
    const msg = fn(s, t);
    saveFront(s);
    setStore(s);
    setTickets(mergeWriteTickets(t));
    if (msg) setNotice(msg);
  };

  const summary = frontSummary(store);
  const byKind = (k: FrontKind) =>
    store.records.filter((r) => r.kind === k && r.category !== "identity-failed");
  const recalls = byKind("recall");
  const recallDone = recalls.filter((r) => !isFrontOpen(r)).length;

  const row = (r: FrontRecord, actions: ReactNode) => (
    <li key={r.id} className="lifecycle-row">
      <span className="live-conv-main">
        <b>{r.patient} — {r.detail}</b>
        <small>
          {r.state} · Queue: {r.queue} · {r.turnaround}
          {r.feeFlag ? ` · ${frontFeeText(profile, r.feeFlag)}` : ""}
          {" "}· {r.source}
          {r.ticketId ? (
            <> · <button type="button" className="ctl" onClick={() => onSelectTicket(r.ticketId as string)}
              aria-label={`Open ticket ${r.ticketId} for ${r.patient}`}>Ticket {r.ticketId}</button></>
          ) : " · No ticket yet — filed when staff act"}
        </small>
      </span>
      {actions ? <span className="lifecycle-actions">{actions}</span> : null}
    </li>
  );
  const btn = (label: string, aria: string, onClick: () => void) => (
    <button type="button" className="chip" aria-label={aria} onClick={onClick}>{label}</button>
  );
  const empty = (what: string) => (
    <p className="cc-empty">No {what} yet — take one on the simulated call above: &ldquo;Recalls, check-in &amp; check-out&rdquo;.</p>
  );
  const panel = (label: string, title: string, sub: string, body: ReactNode) => (
    <div className="cc-panel" aria-label={label}>
      <h4>{title}</h4>
      <p className="cc-sub">{sub}</p>
      {body}
    </div>
  );

  const recallActions = (r: FrontRecord) => {
    const opted = store.optOuts.includes(r.patient) || r.state.startsWith("Opted out");
    const openRecall = r.state.startsWith("Recall due") ||
      r.state.startsWith("Simulated outreach sent");
    return <>
      {r.state.startsWith("Recall due") || opted
        ? btn("Send simulated outreach", `Send simulated recall outreach to ${r.patient}`,
            () => commit((s, t) => sendRecallOutreach(s, t, r.id)))
        : null}
      {openRecall ? <>
        {btn("Simulated patient response: book recall visit",
          `Recall patient response book recall visit ${r.patient}`,
          () => commit((s, t) => respondRecall(s, t, r.id, "book")))}
        {btn("Simulated patient response: decline recall",
          `Recall patient response decline recall ${r.patient}`,
          () => commit((s, t) => respondRecall(s, t, r.id, "decline")))}
        {btn("Simulated patient response: completed elsewhere",
          `Recall patient response completed elsewhere ${r.patient}`,
          () => commit((s, t) => respondRecall(s, t, r.id, "elsewhere")))}
      </> : null}
      {!opted && !r.state.startsWith("Recall completed elsewhere")
        ? btn("Simulated patient response: opt out of recall contact",
            `Recall patient response opt out of recall contact ${r.patient}`,
            () => commit((s, t) => respondRecall(s, t, r.id, "optout")))
        : null}
    </>;
  };

  const checkinActions = (r: FrontRecord) => {
    if (r.state.startsWith("Expected today"))
      return btn("Patient arrived — check in (simulated)",
        `Patient arrived check in ${r.patient} simulated`,
        () => commit((s, t) => checkInStaff(s, t, r.id, "arrive", profile)));
    if (!r.state.startsWith("Checked in")) return null;
    return <>
      {r.formsOutstanding
        ? btn("Forms received by staff (simulated)",
            `Forms received by staff for ${r.patient} simulated`,
            () => commit((s, t) => checkInStaff(s, t, r.id, "forms", profile)))
        : null}
      {r.feeFlag
        ? btn("Fee handled by staff — simulated receipt (simulated)",
            `Fee handled by staff simulated receipt for ${r.patient}`,
            () => commit((s, t) => checkInStaff(s, t, r.id, "fee", profile)))
        : null}
      {btn("Call patient in (simulated)",
        `Call patient in ${r.patient} simulated`,
        () => commit((s, t) => checkInStaff(s, t, r.id, "callin", profile)))}
    </>;
  };

  const checkoutActions = (r: FrontRecord) => {
    if (r.closed || r.state.startsWith("Check-out complete")) return null;
    return <>
      {!(r.followUp ?? "").startsWith("Follow-up booked")
        ? btn("Follow-up booked by staff (simulated)",
            `Follow-up booked by staff for ${r.patient} simulated`,
            () => commit((s, t) => checkOutStaff(s, t, r.id, "followup", profile)))
        : null}
      {r.feeFlag
        ? btn("Simulated receipt issued by staff (simulated)",
            `Simulated receipt issued by staff for ${r.patient}`,
            () => commit((s, t) => checkOutStaff(s, t, r.id, "receipt", profile)))
        : null}
      {btn("Check-out complete (simulated)",
        `Check-out complete for ${r.patient} simulated`,
        () => commit((s, t) => checkOutStaff(s, t, r.id, "complete", profile)))}
    </>;
  };

  return (
    <section className="tickets" id="frontdesk"
      aria-label="Recalls and check-in out — simulated">
      <div className="tickets-head">
        <div>
          <p className="eyebrow">Recalls &amp; check-in/out · Simulated</p>
          <h3>Preventive-care recalls, arrival and check-out — opt-outs honoured, nobody contacted twice.</h3>
          <p className="tickets-sub">
            Simulated recall outreach only — no real SMS, email or
            call is sent. Recall reasons are generic preventive-care
            categories (&ldquo;you&rsquo;re due for a routine preventive
            visit&rdquo;); the clinician determines what&rsquo;s needed and
            PIP shares no diagnosis or results. Opting out is honoured
            immediately and permanently in this demo store — no repeat
            contact after opt-out. Check-in confirms identity before
            any forms or fee flag is shown; fees come only from the
            sample schedule in settings and payment is handled by
            staff at the desk — PIP never takes payment and asks for
            no card details. Check-out instructions are generic, as
            your clinician directed. Seeded people and values are
            synthetic samples.
          </p>
          <p className="tickets-sub" role="status">
            {summary.recallsDue} recall{summary.recallsDue === 1 ? "" : "s"} due / awaiting
            simulated outreach · {summary.recallsAwaiting} awaiting patient
            response · {summary.optedOut} opted out of recall contact (no
            further outreach) · {summary.checkIns} check-in
            {summary.checkIns === 1 ? "" : "s"} expected/open ({summary.waiting} in
            the waiting room) · {summary.checkOuts} check-out
            {summary.checkOuts === 1 ? "" : "s"} ready/open (simulated).
          </p>
          {store.outreachPaused ? (
            <p className="ticket-hint" role="alert">
              Recall outreach is paused for staff review — the stored
              opt-out list could not be verified, so nobody is
              contacted until staff review the opt-out list below
              (simulated).{" "}
              {btn("Staff reviewed opt-out list — resume simulated outreach",
                "Staff reviewed opt-out list resume simulated outreach",
                () => commit((s) => {
                  s.outreachPaused = false;
                  return "Staff reviewed the opt-out list — simulated recall outreach resumed. Opted-out patients remain permanently excluded (simulated).";
                }))}
            </p>
          ) : null}
          {notice ? <p className="ticket-hint" role="status">{notice}</p> : null}
        </div>
      </div>

      <div className="lifecycle-grid">
        {panel("Recall campaign preventive-care due list (simulated)",
          "Recall campaign — preventive-care due list (simulated)",
          `Annual check-up and routine preventive categories, due and overdue. Simulated outreach only; booked / declined / completed-elsewhere / opted-out outcomes per patient. ${recallDone} of ${recalls.length} outcomes recorded. No repeat contact after opt-out — permanent in this demo store.`,
          <>
            <p className="lifecycle-actions">
              {btn("Send simulated outreach to all due",
                "Send simulated recall outreach to all due patients",
                () => commit((s, t) => sendAllRecallOutreach(s, t)))}
            </p>
            {recalls.length === 0 ? empty("recalls") : (
              <ul className="live-conv-list">
                {recalls.map((r) => row(r, recallActions(r)))}
              </ul>
            )}
            <ul className="live-conv-list" aria-label="Recall opt-out list (simulated)">
              {store.optOuts.map((name) => (
                <li key={name} className="lifecycle-row">
                  <span className="live-conv-main">
                    <b>{name} — opted out of recall contact</b>
                    <small>Permanent in this demo store · No further recall outreach · Appointments and care unaffected (simulated)</small>
                  </span>
                </li>
              ))}
            </ul>
          </>)}

        {panel("Check-in and waiting room (simulated)",
          "Check-in & waiting room (simulated)",
          "Arrival with identity confirmation, forms-outstanding and fee flags from the sample schedule, waiting-room status. Payment is handled by staff at the desk — no card details, PIP takes no payment.",
          byKind("check-in").length === 0 ? empty("check-ins") : (
            <ul className="live-conv-list">
              {byKind("check-in").map((r) => row(r, checkinActions(r)))}
            </ul>
          ))}

        {panel("Check-out follow-up and receipt (simulated)",
          "Check-out — follow-up & receipt (simulated)",
          "Follow-up booking offer as your clinician directed, generic instructions summary, fee/receipt routing to staff. PIP gives no clinical advice and takes no payment.",
          byKind("check-out").length === 0 ? empty("check-outs") : (
            <ul className="live-conv-list">
              {byKind("check-out").map((r) => row(r, checkoutActions(r)))}
            </ul>
          ))}
      </div>
      <p className="demo-fineprint">
        Simulated demo — synthetic data only. PIP tickets recall
        responses, check-ins and check-outs for staff; it sends no
        real message, confirms no clinical detail to an unverified
        person, gives no clinical advice, and takes no payment.
      </p>
    </section>
  );
}

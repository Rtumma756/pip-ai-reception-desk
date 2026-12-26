"use client";

import { useEffect, useRef, useState } from "react";
import { storageSet } from "../lib/data-env.mjs";

/* ---------- Phase 5: first-visit onboarding tour ----------
   A short, visual, 3-step tour of the demo — the standing 3-step UI
   pattern (one step at a time, each with its own background + visual,
   few words, one obvious next action, a visible Skip on every step).
   Shows once, on first visit only: closing it by any path (Skip, Done,
   the close button, Escape) writes `pip-tour-seen-v1`, and repeat visits
   never see it again. "Take the tour" in the hero re-opens it on demand.
   Simulated demo throughout — no real calls, synthetic data only. */

export const TOUR_SEEN_KEY = "pip-tour-seen-v1";

type TourStep = {
  title: string;
  line: string;
  tint: string;
  art: React.ReactNode;
};

/* Inline SVG illustrations — no emoji, no network, no animation of their
   own (the step change is the animation, and it collapses to instant
   under prefers-reduced-motion via the global rule in globals.css). */
function ArtPhone() {
  return (
    <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
      <circle cx="60" cy="60" r="46" fill="none" stroke="#1668e3" strokeWidth="4" />
      <circle cx="60" cy="60" r="34" fill="none" stroke="#1668e3" strokeWidth="2" opacity="0.45" />
      <path
        d="M46 44c4-3 8-3 10 1l3 6c1 2 0 5-2 6l-3 2c2 6 7 11 13 13l2-3c1-2 4-3 6-2l6 3c4 2 4 6 1 10-2 3-5 5-9 5-16 0-30-14-30-30 0-4 1-8 3-11z"
        fill="#1668e3"
      />
    </svg>
  );
}

function ArtTicket() {
  return (
    <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
      <rect x="22" y="42" width="76" height="36" rx="8" fill="#1668e3" />
      <circle cx="42" cy="60" r="6" fill="#ffffff" />
      <line x1="56" y1="52" x2="88" y2="52" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
      <line x1="56" y1="62" x2="80" y2="62" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
      <line x1="56" y1="72" x2="88" y2="72" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
      <path d="M60 30l4 8 8 1-6 6 2 8-8-4-8 4 2-8-6-6 8-1z" fill="#6d4bd8" />
    </svg>
  );
}

function ArtInbox() {
  return (
    <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
      <rect x="24" y="30" width="72" height="60" rx="10" fill="none" stroke="#1668e3" strokeWidth="4" />
      <line x1="38" y1="48" x2="82" y2="48" stroke="#1668e3" strokeWidth="4" strokeLinecap="round" />
      <line x1="38" y1="62" x2="82" y2="62" stroke="#1668e3" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      <line x1="38" y1="76" x2="64" y2="76" stroke="#1668e3" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      <circle cx="84" cy="78" r="12" fill="#1668e3" />
      <path d="M79 78l3.5 3.5L89 74" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const STEPS: TourStep[] = [
  {
    title: "Answer a call",
    line: "Pick a scenario, then answer. PIP greets the caller.",
    tint: "tour-tint-1",
    art: <ArtPhone />,
  },
  {
    title: "PIP files a ticket",
    line: "Every reply becomes a ticket — filed as you talk.",
    tint: "tour-tint-2",
    art: <ArtTicket />,
  },
  {
    title: "Find it in the inbox",
    line: "Tickets, callbacks, clinical, admin and operations queues, recalls and check-in/out — all in one place below.",
    tint: "tour-tint-3",
    art: <ArtInbox />,
  },
];

export function TourOverlay({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const returnFocusRef = useRef<Element | null>(null);
  const last = step === STEPS.length - 1;
  const current = STEPS[step];

  /* Every close path marks the tour seen — Skip, Done, the close
     button, and Escape all count as "shown once". Declared before the
     effects below so the keydown handler can call it. */
  const close = () => {
    try {
      storageSet(TOUR_SEEN_KEY, "1");
    } catch {
      /* Storage unavailable — the tour just shows again next visit. */
    }
    onClose();
    const el = returnFocusRef.current as HTMLElement | null;
    if (el && typeof el.focus === "function") el.focus({ preventScroll: true });
  };

  /* Reset to step 1 whenever the tour opens; remember what had focus
     so closing returns it (never strand keyboard focus on the body). */
  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => setStep(0));
    returnFocusRef.current = document.activeElement;
    /* Focus the card itself first — the dialog is the new context, and
       a screen reader announces its label + the step heading. */
    cardRef.current?.focus();
  }, [open ]);

  /* Escape closes from any step. Tab cycles inside the dialog (a light
     focus trap: first/last focusable wrap) so keyboard users can't tab
     out into the page behind the overlay. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !cardRef.current) return;
      const els = Array.from(
        cardRef.current.querySelectorAll<HTMLElement>(
          "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])",
        ),
      ).filter((el) => !el.hasAttribute("disabled"));
      if (els.length === 0) return;
      const first = els[0];
      const lastEl = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const next = () => {
    if (last) close();
    else setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  return (
    <div className="tour-overlay" role="presentation" onClick={close}>
      <div
        className="tour-card"
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-line"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="tour-close"
          onClick={close}
          aria-label="Close tour"
        >
          ×
        </button>
        <div className={`tour-visual ${current.tint}`} key={step}>
          {current.art}
        </div>
        <div className="tour-body">
          <p className="tour-step-label">
            Step {step + 1} of {STEPS.length}
          </p>
          <h2 id="tour-title">{current.title}</h2>
          <p id="tour-line">{current.line}</p>
          <div className="tour-dots" role="group" aria-label="Tour steps">
            {STEPS.map((s, i) => (
              <button
                key={s.title}
                type="button"
                className="tour-dot"
                aria-label={`Go to step ${i + 1}: ${s.title}`}
                aria-current={i === step ? "step" : undefined}
                onClick={() => setStep(i)}
              />
            ))}
          </div>
          <div className="tour-actions">
            {step > 0 ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setStep((s) => s - 1)}
              >
                Back
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-primary"
              onClick={next}
              autoFocus={step === 0}
            >
              {last ? "Try the demo" : "Next"}
            </button>
            <button type="button" className="link-btn tour-skip" onClick={close}>
              Skip tour
            </button>
          </div>
          <p className="tour-fineprint">
            Simulated demo — no real calls, synthetic data only.
          </p>
        </div>
      </div>
    </div>
  );
}

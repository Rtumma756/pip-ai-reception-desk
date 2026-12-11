"use client";

import { useEffect, useState } from "react";

import DemoCall from "./demo";
import { DEFAULT_PROFILE } from "./business";
import { TOUR_SEEN_KEY, TourOverlay } from "./tour";

/* The two concept GIFs live in public/ in the repo. They are served from the
   GitHub repo's raw URLs on this Preview because the Vercel upload path used
   here caps a single file at ~90 KB (argv limit) and the GIFs are 600 KB /
   1.8 MB. The local public/ copies are the canonical assets; once the project
   is deployed through a path without that cap, switch these back to
   "/pip-mascot.gif" and "/pip-demo.gif". */
const MASCOT_GIF_URL =
  "https://raw.githubusercontent.com/Rtumma756/pip-ai-reception-desk/main/public/pip-mascot.gif";
const DEMO_GIF_URL =
  "https://raw.githubusercontent.com/Rtumma756/pip-ai-reception-desk/main/public/pip-demo.gif";

/* Six PIP moods — sample lines from the mascot concept (simulated demo copy). */
const STATES = [
  {
    name: "Warm",
    when: "A new caller",
    line: "Hi, this is Pip, your AI receptionist. How can I help today?",
  },
  {
    name: "Empathetic",
    when: "A missed appointment",
    line: "I'm so sorry you missed your appointment — let's get you rebooked.",
  },
  {
    name: "Curious",
    when: "An unclear reference",
    line: "I heard either 1042 or 1043. Could you read the last digit again?",
  },
  {
    name: "Calm",
    when: "A frustrated caller",
    line: "I can hear how frustrating this has been. Would you like me to get someone on the line?",
  },
  {
    name: "Reassuring",
    when: "The plan, confirmed",
    line: "You're all set. I'll send a confirmation and a reminder the day before.",
  },
  {
    name: "Delighted",
    when: "Resolved, with a smile",
    line: "Wonderful — see you Thursday!",
  },
] as const;

const FLOW = ["Incoming", "AI intake", "Ticket", "Schedule", "Callback", "Outcome"];

function PipMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 12h2l2-6 3 12 3-9 2 3h6"
        stroke="#06231d"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function useGifFallback(poster: string) {
  // Ref callback: swaps a failed GIF to its local poster. A plain onError
  // prop is not enough — if the GIF errors before React hydrates, the error
  // event fires before the handler exists. So check on mount too.
  return (el: HTMLImageElement | null) => {
    if (!el || el.dataset.fallbackBound) return;
    el.dataset.fallbackBound = "1";
    const swap = () => {
      if (!el.currentSrc.endsWith(poster)) el.src = poster;
    };
    el.addEventListener("error", swap, { once: true });
    if (el.complete && el.naturalWidth === 0) swap();
  };
}

export default function Home() {
  const [activeState, setActiveState] = useState(0);
  const [flowStep, setFlowStep] = useState(0);
  /* Phase 4: the business name from the profile (loaded from storage in
     the demo after mount) — shown in the hero note. Starts as the
     default, so the server render and the first client render agree. */
  const [practiceName, setPracticeName] = useState(DEFAULT_PROFILE.name);
  /* Phase 5: first-visit onboarding tour — opens once, on first visit
     only (the overlay writes pip-tour-seen-v1 on any close). The hero
     "Take the tour" button re-opens it on demand. Initial state is
     closed on server and first client render alike, so no hydration
     mismatch; the effect opens it after mount. */
  const [tourOpen, setTourOpen] = useState(false);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        /* Phase 8: ?fresh=1 (shared link) shows the tour again even
           for a returning visitor — demo.tsx removes the seen flag
           synchronously before stripping the param, and this check
           also honours the param directly if it is still present. */
        const fresh =
          new URL(window.location.href).searchParams.get("fresh") === "1";
        if (fresh || !localStorage.getItem(TOUR_SEEN_KEY)) setTourOpen(true);
      } catch {
        /* Storage unavailable — no tour this visit. */
      }
    });
  }, []);
  const state = STATES[activeState];
  const mascotFallback = useGifFallback("/pip-mascot-poster.png");
  const demoFallback = useGifFallback("/pip-demo-poster.png");

  return (
    <>
      {/* O-1 (first load): preload the hero mascot poster at highest priority
          so it paints before the 613 KB GIF finishes — the hero is never a
          blank dark box on first load. (React 19 hoists this to <head>.) */}
      <link rel="preload" as="image" href="/pip-mascot-poster.png" fetchPriority="high" />
      {/* ---------- sticky nav ---------- */}
      <header className="nav">
        <div className="nav-inner">
          <a className="brand" href="#top" aria-label="PIP — AI Reception Desk, back to top">
            <span className="brand-mark">
              <PipMark />
            </span>
            PIP <small>AI RECEPTION DESK</small>
          </a>
          <nav className="nav-links" aria-label="Sections">
            <a href="#how-it-works">How it works</a>
            <a href="#states">PIP&rsquo;s moods</a>
            <a href="#demo">See it in action</a>
            <a href="#tickets">Tickets</a>
            <a href="#dashboard">Dashboard</a>
          </nav>
          <a className="btn btn-primary btn-sm nav-cta" href="#demo">
            Try the demo
          </a>
        </div>
      </header>

      <main id="top">
        {/* ---------- hero ---------- */}
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="fade-in">
              <p className="eyebrow">Incoming call</p>
              <h1>
                A missed appointment.
                <br />
                An <span className="accent">incoming call.</span>
              </h1>
              <p className="lede">
                One business number. Every callback tied to its ticket. PIP answers,
                listens, books the new slot — and nothing falls through the cracks.
              </p>
              <div className="hero-ctas">
                <a className="btn btn-primary" href="#demo">
                  Try the demo
                </a>
                <a className="btn btn-ghost" href="#how-it-works">
                  How it works
                </a>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setTourOpen(true)}
                >
                  Take the tour
                </button>
              </div>
              <p className="hero-note">
                Simulated demo for {practiceName} — no real calls, synthetic
                data only. Always free.
              </p>
            </div>

            <div className="mascot-card fade-in">
              <div className="mascot-media">
                <img
                  ref={mascotFallback}
                  className="mascot-gif"
                  src={MASCOT_GIF_URL}
                  alt="PIP, the AI receptionist robot, cycling through its six moods: Warm, Empathetic, Curious, Calm, Reassuring, Delighted"
                  width={800}
                  height={450}
                />
                <img
                  className="mascot-poster"
                  src="/pip-mascot-poster.png"
                  alt="PIP, the AI receptionist robot, in its Warm mood"
                  width={800}
                  height={450}
                  fetchPriority="high"
                />
              </div>
              <div className="mascot-caption">
                <div>
                  <strong>PIP</strong> <span>/ Receptionist</span>
                </div>
                <span className="state-pill">{state.name}</span>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- six states ---------- */}
        <section className="states" id="states" aria-label="PIP's six moods">
          <div className="wrap">
            <div className="states-grid" role="group" aria-label="Choose a mood to hear PIP's sample reply">
              {STATES.map((s, i) => (
                <button
                  key={s.name}
                  type="button"
                  className="state-btn"
                  aria-pressed={activeState === i}
                  onClick={() => setActiveState(i)}
                >
                  <span className="dot" aria-hidden="true" />
                  <b>{s.name}</b>
                  <small>{s.when}</small>
                </button>
              ))}
            </div>
            <div className="state-line" key={activeState} aria-live="polite">
              <span className="q" aria-hidden="true">&ldquo;</span>
              <p>
                {state.line}
                <span>
                  {state.name} — {state.when}. Sample reply from the concept demo.
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* ---------- flow strip ---------- */}
        <section className="flow" aria-label="How a call flows through PIP">
          <div className="wrap">
            <div className="flow-track">
              <div className="flow-bar" aria-hidden="true">
                <i style={{ width: `${((flowStep + 1) / FLOW.length) * 100}%` }} />
              </div>
              <div className="flow-steps">
                {FLOW.map((step, i) => (
                  <div
                    key={step}
                    className={`flow-step${i === flowStep ? " active" : ""}${i < flowStep ? " done" : ""}`}
                  >
                    <span className="n" aria-hidden="true">
                      {i + 1}
                    </span>
                    {step}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ---------- how it works (3 steps) ---------- */}
        <section className="section" id="how-it-works">
          <div className="wrap">
            <p className="eyebrow">How it works</p>
            <h2 className="h2">Three steps. No missed calls.</h2>
            <p className="lede">
              PIP picks up, understands the caller, and turns the conversation into
              something your team can act on.
            </p>
            <div className="how-grid">
              <article className="how-card">
                <div className="how-num" aria-hidden="true">1</div>
                <h3>PIP answers</h3>
                <p>
                  One business number. PIP greets every caller in character — warm on
                  hello, empathetic when something went wrong.
                </p>
              </article>
              <article className="how-card">
                <div className="how-num" aria-hidden="true">2</div>
                <h3>Intake becomes a ticket</h3>
                <p>
                  Name, need, preferred time, phone number — captured in the
                  conversation and filed as a ticket, e.g. PIP-1001.
                </p>
              </article>
              <article className="how-card">
                <div className="how-num" aria-hidden="true">3</div>
                <h3>Callback tied to its ticket</h3>
                <p>
                  The new slot is booked, the callback is logged, and the outcome is
                  recorded — all on the same ticket. Nothing gets lost.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* ---------- demo showcase ---------- */}
        <section className="showcase" id="demo">
          <div className="wrap">
            <div className="center">
              <p className="eyebrow">See it in action</p>
              <h2 className="h2">A missed appointment, handled.</h2>
              <p className="lede">
                Maya Patel missed her appointment. She calls the one business number —
                and PIP takes it from there. Pick a scenario — a missed appointment,
                a new-patient booking, or a reschedule — then answer the call.
              </p>
            </div>
            <DemoCall
              onStateChange={setActiveState}
              onFlowStep={setFlowStep}
              onProfileName={setPracticeName}
            />

            <h3 className="concept-h">Concept demo — the same call, animated</h3>
            <div className="showcase-frame concept">
              <div className="showcase-bar" aria-hidden="true">
                <i />
                <i />
                <i />
                <span>CONCEPT DEMO</span>
              </div>
              <div className="showcase-media">
                <img
                  ref={demoFallback}
                  className="demo-gif"
                  src={DEMO_GIF_URL}
                  alt="Concept demo of the AI Reception Desk: an incoming call from Maya Patel about a missed appointment flows through intake, ticket, schedule, callback and outcome"
                  width={960}
                  height={540}
                  loading="lazy"
                />
                <img
                  className="demo-poster"
                  src="/pip-demo-poster.png"
                  alt="Concept demo frame: an incoming call from Maya Patel about a missed appointment"
                  width={960}
                  height={540}
                  /* O-1: eager, not lazy — the poster must already be in
                     place when the showcase scrolls into view, so the area
                     is never a blank dark box while the 1.8 MB GIF loads.
                     The GIF itself stays lazy. */
                />
              </div>
              <p className="showcase-note">
                <b>Concept demo.</b>
                <span>
                  This animation shows the product concept with synthetic data. No real
                  calls are placed, no real people are involved. The interactive demo
                  above lets you answer the call yourself.
                </span>
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* ---------- footer ---------- */}
      <footer className="footer">
        <div className="wrap footer-inner">
          <a className="brand" href="#top">
            <span className="brand-mark">
              <PipMark />
            </span>
            PIP <small>AI RECEPTION DESK</small>
          </a>
          <p>
            Simulated demo — no real calls, synthetic data only.
            <br />
            Always free. No keys, no paywall.
          </p>
          <p className="spacer">One business number. Every callback tied to its ticket.</p>
        </div>
      </footer>

      {/* Phase 5: first-visit onboarding tour (3 steps, dismissible). */}
      <TourOverlay open={tourOpen} onClose={() => setTourOpen(false)} />
    </>
  );
}

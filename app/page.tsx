"use client";

import { useCallback, useEffect, useState } from "react";

import DemoCall from "./demo";
import { DEFAULT_PROFILE, type SavedTicket } from "./business";
import { Features, Hero, Industries, PipMark, TrustStrip } from "./hero";
import { TOUR_SEEN_KEY, TourOverlay } from "./tour";
import { storageGet } from "../lib/data-env.mjs";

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
  /* Rebrand: hero activity cards mirror the demo ticket store, and the
     mascot badge mirrors PIP's speaking state. */
  const [heroTickets, setHeroTickets] = useState<SavedTicket[]>([]);
  const [pipSpeaking, setPipSpeaking] = useState(false);
  const handleTickets = useCallback((t: SavedTicket[]) => setHeroTickets(t), []);
  const handleSpeaking = useCallback((v: boolean) => setPipSpeaking(v), []);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        /* Phase 8: ?fresh=1 (shared link) shows the tour again even
           for a returning visitor — demo.tsx removes the seen flag
           synchronously before stripping the param, and this check
           also honours the param directly if it is still present. */
        const fresh =
          new URL(window.location.href).searchParams.get("fresh") === "1";
        if (fresh || !storageGet(TOUR_SEEN_KEY)) setTourOpen(true);
      } catch {
        /* Storage unavailable — no tour this visit. */
      }
    });
  }, []);
  /* Premium Batch 1: nav scroll-to-active — presentation only. The
     link for the section in view is highlighted and marked
     aria-current; labels, hrefs and order are unchanged. */
  const [activeNav, setActiveNav] = useState("");
  useEffect(() => {
    const ids = ["how-it-works", "states", "demo", "tickets", "dashboard"];
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActiveNav(e.target.id);
        }
      },
      { rootMargin: "-30% 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  const state = STATES[activeState];
  const mascotFallback = useGifFallback("/pip-mascot-poster.png");
  const demoFallback = useGifFallback("/pip-demo-poster.png");

  return (
    <>
      {/* Rebrand: the hero mascot is inline SVG — it paints instantly,
          no poster preload needed. The concept GIF lives in the moods
          strip below with its poster fallback (O-1 preserved there). */}
      {/* ---------- sticky nav ---------- */}
      <header className="nav">
        <div className="nav-inner">
          <a className="brand" href="#top" aria-label="PIP — AI Front Desk and Contact Center, back to top">
            <span className="brand-mark">
              <PipMark />
            </span>
            <span className="brand-text">
              PIP <small>AI FRONT DESK &amp; CONTACT CENTER</small>
            </span>
          </a>
          <nav className="nav-links" aria-label="Sections">
            <a href="#how-it-works" className={activeNav === "how-it-works" ? "nav-active" : undefined} aria-current={activeNav === "how-it-works" ? "true" : undefined}>How it works</a>
            <a href="#states" className={activeNav === "states" ? "nav-active" : undefined} aria-current={activeNav === "states" ? "true" : undefined}>PIP&rsquo;s moods</a>
            <a href="#demo" className={activeNav === "demo" ? "nav-active" : undefined} aria-current={activeNav === "demo" ? "true" : undefined}>Live demo</a>
            <a href="#tickets" className={activeNav === "tickets" ? "nav-active" : undefined} aria-current={activeNav === "tickets" ? "true" : undefined}>Tickets</a>
            <a href="#dashboard" className={activeNav === "dashboard" ? "nav-active" : undefined} aria-current={activeNav === "dashboard" ? "true" : undefined}>Command Center</a>
          </nav>
          <a className="btn btn-primary btn-sm nav-cta" href="#demo">
            Try the live demo
          </a>
        </div>
      </header>

      <main id="top">
        {/* ---------- hero (rebrand §1/§3/§4) ---------- */}
        <Hero
          state={activeState}
          speaking={pipSpeaking}
          tickets={heroTickets}
          practiceName={practiceName}
          onTour={() => setTourOpen(true)}
        />

        {/* Premium Batch 1: honest trust strip under the hero. */}
        <TrustStrip />

        {/* ---------- industries + features (rebrand §6) ---------- */}
        <Industries />
        <Features />

        {/* ---------- six states ---------- */}
        <section className="states" id="states" aria-label="PIP's six moods">
          <div className="wrap">
            <p className="eyebrow">PIP&rsquo;s moods</p>
            <h2 className="h2">One receptionist, six moods.</h2>
            <p className="lede" style={{ marginBottom: 28 }}>
              PIP reads the moment — warm on hello, calm when it matters.
              Tap a mood; the hero PIP and the live demo wear the same face.
            </p>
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
            <figure className="mascot-card" style={{ margin: "28px 0 0" }}>
              <div className="mascot-media">
                <img
                  ref={mascotFallback}
                  className="mascot-gif"
                  src={MASCOT_GIF_URL}
                  alt="Concept animation of PIP, the AI receptionist robot, cycling through its six moods: Warm, Empathetic, Curious, Calm, Reassuring, Delighted"
                  width={800}
                  height={450}
                  loading="lazy"
                />
                <img
                  className="mascot-poster"
                  src="/pip-mascot-poster.png"
                  alt="PIP, the AI receptionist robot, in its Warm mood (concept art)"
                  width={800}
                  height={450}
                />
              </div>
              <figcaption className="mascot-caption">
                <div>
                  <strong>Concept animation</strong>{" "}
                  <span>/ PIP&rsquo;s six moods, animated — simulated</span>
                </div>
                <span className="state-pill">{state.name}</span>
              </figcaption>
            </figure>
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
            <h2 className="h2">Three steps. Nothing falls through.</h2>
            <p className="lede">
              PIP picks up, understands the caller, and turns the conversation into
              something your team can act on.
            </p>
            <div className="how-grid">
              <article className="how-card">
                <div className="how-num" aria-hidden="true">1</div>
                <h3>PIP answers</h3>
                <p>
                  PIP greets every caller in character — warm on hello,
                  empathetic when something went wrong, calm under pressure.
                </p>
              </article>
              <article className="how-card">
                <div className="how-num" aria-hidden="true">2</div>
                <h3>Intake becomes a ticket</h3>
                <p>
                  Name, need and preferred time — gathered in the conversation
                  and filed as a ticket, e.g. PIP-1001, routed to the right
                  person on your team.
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
              <p className="eyebrow">Live demo · Simulated</p>
              <h2 className="h2">A missed appointment, handled.</h2>
              <p className="lede">
                Maya Patel missed her appointment and calls {practiceName} —
                PIP takes it from there. Pick a scenario — a missed appointment,
                a new-patient booking, or a reschedule — then answer the call.
              </p>
            </div>
            <DemoCall
              onStateChange={setActiveState}
              onFlowStep={setFlowStep}
              onProfileName={setPracticeName}
              onTicketsChange={handleTickets}
              onSpeakingChange={handleSpeaking}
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
                  alt="Concept demo of PIP, the AI front desk: an incoming call from Maya Patel about a missed appointment flows through intake, ticket, schedule, callback and outcome"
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
            <span className="brand-text">
              PIP <small>AI FRONT DESK &amp; CONTACT CENTER</small>
            </span>
          </a>
          <p>
            Simulated demo — no real calls, synthetic data only.
            <br />
            Always free. No keys, no paywall.
          </p>
          <p className="spacer">Every callback tied to its ticket.</p>
        </div>
      </footer>

      {/* Phase 5: first-visit onboarding tour (3 steps, dismissible). */}
      <TourOverlay open={tourOpen} onClose={() => setTourOpen(false)} />
    </>
  );
}

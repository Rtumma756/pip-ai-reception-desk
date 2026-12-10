"use client";

import { useState } from "react";

/* ---------- Phase 5: shareable demo link ----------
   Copies a clean URL that opens the demo fresh: no hash state — `?fresh=1`
   tells the demo to start at the incoming-call picker AND to clear this
   browser's stored tickets before the picker renders (see the mount
   effect in app/demo.tsx), and `#demo` lands the visitor on the demo
   itself. Call state is in-memory only, so a fresh load always lands on
   the picker; the param makes the guarantee explicit and is stripped
   from the address bar on load. Tickets are per-browser localStorage,
   so a shared link never carries the sharer's tickets with it — and
   ?fresh=1 also clears the opener's own stored tickets, so a shared
   link never shows the opener's old tickets either. */
export function ShareDemoButton() {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}?fresh=1#demo`;
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      /* Clipboard API unavailable (or denied) — the textarea fallback
         works without permissions. */
      try {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      } catch {
        ok = false;
      }
    }
    setCopied(ok);
    setFailed(!ok);
    window.setTimeout(() => {
      setCopied(false);
      setFailed(false);
    }, 3000);
  };

  return (
    <>
      <button
        type="button"
        className="ctl share-btn"
        onClick={share}
        aria-label="Share this demo — copy link"
      >
        {copied ? "Link copied" : "Share this demo"}
      </button>
      {copied ? (
        <span className="share-status" role="status">
          Link copied — it opens the demo fresh.
        </span>
      ) : null}
      {failed ? (
        <span className="share-status share-failed" role="status">
          Couldn&rsquo;t copy — copy the address from your browser instead.
        </span>
      ) : null}
    </>
  );
}

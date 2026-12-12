"use client";

/* Affirmation-tail guard (split from app/matcher-correction.tsx in
   the D-32 round, which sat 48 B under the 92,160 B per-file cap;
   behaviour-neutral move, same code). Returns null to clarify, or
   the (possibly unchanged) text to continue matching. */

import type { Choice } from "./scenarios";

export function applyTailGuard(t: string, choices: Choice[], cancelOnOffer: boolean): string | null {
/* D-30 general participle-tail guard, extended D-31 to every
   affirmation head and made value-aware. Rounds D-28/D-29
   enumerated tail grammar, and each round a tail one step
   beyond it committed — infinitive tails, after-tails,
   for-the-next-patient, bare different/another + any noun —
   because some heads (sorted/agreed/confirmed) are bare
   affirmation words in the inner rules and a yes-prefix
   commits via the book-it/move-it rules. D-30 enforced the
   rule for participle heads, but an affirming-verb tail then
   exempted any modifier smuggled after it (a different day,
   the other slot/clinic, "without booking it", "yesterday",
   "next month", "until Friday"), and soft affirmation heads
   outside the list (all set / ready / pleased / sure /
   certain / set / good / signed up / wrapped up / sealed /
   slotted in / inked in / in the diary) committed the wrong
   action. The rule, enforced directly for EVERY affirmation
   head uniformly: the exemption holds only for an empty or
   benign tail (polite tail, sorted out, done deal, on/for a
   stated offered value, for me/us, an object/diary
   complement, a place/channel complement — at reception,
   with the clinic, over the phone, by text) or a tail
   affirming exactly THIS beat's action on THIS beat's value
   and nothing else. A modifier naming a different
   day/time/place/object (other/another/different + any noun,
   a non-offered day, next/last week/month, yesterday,
   tonight/evening, until <day>, a later date, somewhere
   else), or negating the affirming verb (without/not/never
   + gerund/infinitive), voids the exemption however the
   affirming verb is phrased. Any other substantive tail — a
   different action, a different person, against/instead/
   pending, or a tail the matcher does not understand —
   clarifies. Bare soft affirmations ("all set", "sure")
   still commit. Runs after the marker-supersede and
   correction rewrite, so "handled by scrapping it, actually
   yes book it" and "up to you, actually yes book it" still
   resolve to the final value; a yes-prefix affirming a
   different action than the tail never re-exempts it. */
const moveChips = choices.filter((c) => /move it/i.test(c.label)).length;
const bookChip = choices.some((c) => /book it/i.test(c.label));
const cancelMoveChip = choices.some((c) => /cancel|move it/i.test(c.label));
const callbackBeat = choices.some((c) => /^callback-/.test(c.tag ?? ""));
const valueBeat = choices.some((c) => /^yes/i.test(c.label) || c.slotId || /^(callback|handoff)-/.test(c.tag ?? ""));
/* D-32: full-value comparison. The D-31 guard compared only
   the day, so the offered day at a different part-of-day, a
   bare different clock time, a named person, or a relative
   move (earlier / pushing back / after Friday) committed the
   offered slot ("book it Thursday afternoon" at a Thursday-
   morning confirm). Now every stated component — day, part
   of day, clock time, person, relative direction — must be
   a subset of one offered combo (a chip's value, or the
   implicit confirmed value: Thursday/Wednesday morning for
   book/move-confirm, Friday 11 a.m. for cancel-confirm,
   the labelled callback values); any component that differs
   from / is not part of the offered value voids the
   affirmation and clarifies, in tails, bare imperatives,
   soft heads and booked-for forms alike. A distinct stated
   alternative that matches a chip still resolves (rather /
   preferably / preference finals below). */
const D32_HOUR: Record<string, string> = {
  one: "1", two: "2", three: "3", four: "4", five: "5", six: "6",
  seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12",
};
type Combo = { day?: string; part?: string; clock?: string; date?: number; exact?: boolean; week?: string; rel?: boolean };
/* D-33: calendar date of each offered day in the demo week
   (today Fri Dec 11, tomorrow 12th, Wednesday 16th, Thursday
   17th, existing Friday 11th) — a stated date is a value
   component like day/part/clock ("on the 17th" is the offered
   Thursday and commits; "on the 18th" clarifies). */
const DAY_DATE: Record<string, number> = {
  today: 11, tomorrow: 12, wednesday: 16, thursday: 17, friday: 11,
};
const combos: Combo[] = [];
for (const c of choices) {
  const sid = c.slotId ?? c.offeredSlotId;
  if (sid === "thu-am") combos.push({ day: "thursday", part: "morning", clock: "10:30", date: 17 });
  else if (sid === "thu-pm") combos.push({ day: "thursday", part: "afternoon", clock: "2:00", date: 17 });
  else if (sid === "wed-am") combos.push({ day: "wednesday", part: "morning", clock: "9:15", date: 16 });
  else {
    const lab = c.label.toLowerCase();
    const day = lab.match(/\b(thursday|wednesday|friday|today|tomorrow)\b/)?.[1];
    const clk = lab.match(/(\d{1,2}):(\d{2})\s*([ap])\.m\./);
    if (day || clk)
      combos.push({
        day,
        part: clk ? (clk[3] === "a" ? "morning" : "afternoon") : undefined,
        clock: clk ? `${Number(clk[1])}:${clk[2]}` : undefined,
        date: day ? DAY_DATE[day] : undefined,
      });
  }
}
const slotChips = choices.some((c) => c.slotId || c.offeredSlotId);
if (!slotChips && valueBeat) {
  if (choices.some((c) => /cancel it/i.test(c.label)) && cancelOnOffer &&
      !choices.some((c) => /move it|book it/i.test(c.label)))
    combos.push({ day: "friday", part: "morning", clock: "11:00", date: 11 });
  else if (choices.some((c) => /book it|move it/i.test(c.label)))
    combos.push(
      { day: "thursday", part: "morning", clock: "10:30", date: 17 },
      { day: "wednesday", part: "morning", clock: "9:15", date: 16 },
    );
  else if (choices.some((c) => c.tag === "callback-confirm"))
    combos.push(
      { day: "thursday", part: "morning", clock: "10:30", date: 17 },
      { day: "today", part: "afternoon", clock: "3:00", date: 11 },
    );
}
/* D-39: week offset is a value component — today/tomorrow/
   the existing Friday are this week, Wednesday/Thursday of
   the demo week are next week ("thursday morning, this
   week" stated a different week and committed). */
for (const c of combos)
  if (c.day) c.week = c.day === "thursday" || c.day === "wednesday" ? "next" : "this";
/* D-37: digit meridiem clocks, attached or spaced, hour-only
   or with minutes ("10am", "10 am", "10 a m", "10 30am" from
   10:30am, "1030am", "10h30am") are exact clock components
   like every other notation. Only the meridiem part was read
   before, so "book it at 10am" committed Thu 10:30 and
   "book it at 3pm" committed Thu 2:00. */
const DIGIT_MER_SRC =
  "\\d{1,2} \\d{2}(?:am|pm)|\\d{1,2} \\d{2} (?:am|pm|a m|p m)|\\d{1,2}h\\d{2}(?:am|pm)|\\d{3,4}(?:am|pm)|\\d{1,2}(?:am|pm)|\\d{1,2} (?:am|pm|a m|p m)";
const parseDigitMer = (whole: string): { h: number; m: number; part: string; valid: boolean } => {
  const mm = whole.replace(/\s+/g, "").match(/^(\d{1,4})(?:h(\d{2}))?(am|pm)$/) ??
    whole.match(/^(\d{1,2}) (\d{2}) ?(am|pm)$/) ??
    whole.match(/^(\d{1,2}) (\d{2}) (a|p) m$/);
  let h = 0, m = 0, mer = "am";
  if (mm && mm.length === 4 && whole.includes("h")) { h = Number(mm[1]); m = Number(mm[2]); mer = mm[3]; }
  else if (mm && / /.test(whole.trim()) && mm[2] && mm[2].length === 2 && /\d/.test(mm[2])) {
    h = Number(mm[1]); m = Number(mm[2]); mer = mm[3].length === 1 ? `${mm[3]}m` : mm[3];
  } else if (mm) {
    const digits = mm[1];
    mer = mm[3] ?? mm[2];
    if (digits.length >= 3) { h = Number(digits.slice(0, -2)); m = Number(digits.slice(-2)); }
    else { h = Number(digits); m = 0; }
  }
  return { h, m, part: mer === "am" ? "morning" : "afternoon",
    valid: h >= 1 && h <= 12 && m < 60 };
};
const statedCombo = (s: string): Combo => {
  const x = s
    /* D-38: "noon and night" is the preference tail, not a
       stated noon clock; bare noon/midday/midnight below are
       exact 12:00 clock components like every other notation
       ("book it at midday" committed Thu 10:30, "get someone
       at noon" committed the handoff). */
    .replace(/\bnoon and night\b/g, " ")
    .replace(/\brather than (?:thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow|morning|afternoon|evening)(?: (?:morning|afternoon|evening))?/g, " ")
    .replace(/\b(?:not|no|never|just not) (?:on |for |in |at )?(?:the )?(?:thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow|morning|afternoon|evening|noon|midday|midnight|tonight|yesterday|this (?:morning|afternoon|evening|week|weekend)|end of (?:the )?day|first thing)(?: (?:morning|afternoon|evening))?\b/g, " ")
    .replace(/\b(thursday|wednesday|friday|today|tomorrow|morning|afternoon) (?:is |are )?(?:ruled out|dead to (?:me|us)|off the (?:table|list)|a dead (?:duck|dodo)|toast|history)\b/g, " ");
  const x1 = x.replace(/\b(?:do not|dont|never|not) (?:book|move|cancel|keep|reserve|confirm) (?:thursday|wednesday|today|tomorrow|morning|afternoon)(?: (?:morning|afternoon|evening))?\b/g, " ");
  const x2 = x1.replace(/\b(?:dump|drop|scrap|scratch|forget|park|table|axe|nix|bin|ditch|remove|delete|skip|leave) (?:thursday|wednesday|today|tomorrow|morning|afternoon)(?: (?:morning|afternoon|evening))?\b/g, " ");
  let day = x2.match(/\b(thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow)\b/)?.[1];
  const parts = [...x2.matchAll(/\b(morning|afternoon|evening)\b/g)].map((m) => m[1]);
  /* D-39: relative-time phrases are stated value components,
     final segment wins — this-morning/afternoon/evening and
     tonight name today at that part, yesterday/weekend name
     a non-offered day, end/close-of-day names today evening,
     this-week names the week offset, first-thing names an
     early sub-part (a time no chip offers at any beat,
     slot included — superseding the older slot clear
     "thursday morning first thing"), an in-N-minutes/hours
     offset names a time from now no chip offers, and an
     early/late/mid sub-part modifier likewise. Benign tokens
     (end/first/minutes/tonight/yesterday/this/week) parsed
     as no stated time before, so a final naming a different
     time committed the offered slot at every beat, handoff
     included. */
  let week: string | undefined;
  let relTime = false;
  const thisPart = x2.match(/\bthis (morning|afternoon|evening)\b/);
  if (thisPart) { day = "today"; if (!parts.includes(thisPart[1])) parts.push(thisPart[1]); }
  if (/\btonight\b/.test(x2)) { day = "today"; if (!parts.includes("evening")) parts.push("evening"); }
  if (/\byesterday\b/.test(x2)) day = "yesterday";
  if (/\b(?:this |next |last )?weekend\b/.test(x2)) day = "weekend";
  if (/\b(?:end|close) of (?:the )?(?:day|business|workday)\b|\bday end\b|\bclose of business\b|\bend of today\b/.test(x2)) {
    if (!day) day = "today";
    if (!parts.includes("evening")) parts.push("evening");
  }
  if (/\bthis week\b/.test(x2)) week = "this";
  if (/\bfirst thing\b/.test(x2)) {
    if (!parts.includes("morning")) parts.push("morning");
    relTime = true;
  }
  if (/\b(?:in|within) (?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|\d+|a few|a couple of|half an?) (?:minutes?|mins?|hours?|hrs?|seconds?|secs?)\b|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|fifty|sixty|\d+) (?:minutes?|hours?) from now\b/.test(x2))
    relTime = true;
  if (/\b(?:early|late|mid) (?:morning|afternoon|evening)\b/.test(x2) && !choices.some((c) => c.slotId))
    relTime = true;
  /* D-34: a meridiem after a stated clock is a part-of-day
     component ("1030 pm" is not the 10:30 a.m. slot, "two am"
     is not the 2 p.m. slot); "i am in" carries no clock, so
     the meridiem must follow a digit/clock word. */
  const meridiem = x2.match(
    /\b(?:\d{1,4}|ten|eleven|twelve|nine|two|three|four|thirty|fifteen|hundred) ?(am|pm)\b|\b(?:\d{1,4}|ten|eleven|twelve|nine|two|three|four|thirty|fifteen|hundred) (a|p) m\b/,
  );
  if (meridiem) parts.push((meridiem[1] ?? `${meridiem[2]}m`) === "am" ? "morning" : "afternoon");
  /* D-33/D-34: every clock notation is the same component —
     digit pair ("10 45"), run-together HHMM ("1045", "0915",
     "1430", 24-hour), hundred-form ("fourteen hundred",
     "fifteen hundred"), minutes past/to ("ten to eleven" =
     10:50), half/quarter past/to, hour + minute words in
     12- or 24-hour form ("fourteen thirty"), bare at-hour.
     A notation stating minutes is exact ("1000" is 10:00, not
     the bare hour "at ten" for a 10:30 slot); a matching
     notation commits, any other stated clock clarifies. */
  const MIN: Record<string, number> = {
    five: 5, ten: 10, fifteen: 15, twenty: 20, "twenty five": 25,
    thirty: 30, "thirty five": 35, forty: 40, "forty five": 45,
    fifty: 50, "fifty five": 55, quarter: 15, half: 30,
  };
  const HOUR24: Record<string, number> = {
    ...Object.fromEntries(Object.entries(D32_HOUR).map(([k, v]) => [k, Number(v)])),
    thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
    "twenty one": 21, "twenty two": 22, "twenty three": 23, zero: 0,
  };
  const normClock = (h: number, m: number): string =>
    `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")}`;
  let clock: string | undefined;
  let exact = false;
  /* D-35: an unambiguous 24-hour notation carries its part of
     day as a component — 2230 is 10:30 in the evening, not the
     10:30 a.m. slot (the 12-hour wrap committed it), 0200 is
     2 a.m., not the 2 p.m. slot, 2300 is not Friday 11 a.m.
     Matching 24-hour forms (1030, 1400, 1100, 1500, 10h30,
     fourteen hundred) keep their part and commit. */
  let part24: string | undefined;
  const partOf24 = (h: number): string =>
    h === 0 || h >= 18 ? "evening" : h >= 12 ? "afternoon" : "morning";
  const rel = x2.match(/\b(five|ten|fifteen|twenty five|twenty|thirty five|thirty|forty five|forty|fifty five|fifty|quarter|half) (?:minutes )?(past|to) (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/);
  const hundred = x2.match(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty three|twenty two|twenty one|twenty) hundred\b/);
  /* D-36: digit hundred-form is the same clock component
     ("15 hundred" = 15:00 commits at the today-3 callback,
     "23 hundred" clarifies at the Friday 11 a.m. cancel). */
  const digitHundred = x2.match(/\b(\d{1,2}) hundred(?: (oh five|five|ten|fifteen|twenty five|twenty|thirty five|thirty|forty five|forty|fifty five|fifty))?\b/);
  const hhmm = x2.match(/\b(\d{3,4})\b/);
  const digitPair = x2.match(/\b(\d{1,2}) (\d{2})\b/);
  const hourMin = x2.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty three|twenty two|twenty one|twenty) (oh five|five|ten|fifteen|twenty five|twenty|thirty five|thirty|forty five|forty|fifty five|fifty)\b/);
  /* D-35: bare UK "half <hour>" is half past that hour
     ("half ten" = 10:30 commits, "half eleven" = 11:30 and
     "half two" = 2:30 clarify); h-notation ("10h30",
     "14h00") is the same exact clock component. */
  const halfHour = x2.match(/\bhalf (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b(?! past\b)/);
  const hNotation = x2.match(/\b(\d{1,2}) ?h ?(\d{2})\b/) ??
    x2.match(/\b(\d{1,2})h\b/);
  /* D-36: an hour-only clock carrying a part of day states
     that exact hour — "ten in the morning" is 10:00, not the
     offered Thu 10:30 (the bare hour "at ten" still names the
     offered hour); "eleven in the morning" (Sam 11:00) and
     "two in the afternoon" (Thu 14:00) match exactly and
     commit. O'clock / am-pm forms are exact the same way. */
  const cm =
    x2.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2}) (?:o clock|oclock)(?: in the (morning|afternoon|evening))?\b/) ??
    x2.match(/\bat (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty three|twenty two|twenty one|twenty|\d{1,2})(?: (am|pm)| in the (morning|afternoon|evening))?\b/) ??
    x2.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2}) in the (morning|afternoon|evening)\b/) ??
    x2.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) (am|pm)\b/);
  const cmExact = !!cm && /(?:o clock|oclock|am|pm|in the (?:morning|afternoon|evening))\b/.test(cm[0]);
  const digitMer = x2.match(new RegExp(`\\b(?:${DIGIT_MER_SRC})\\b`));
  const noonM = x2.match(/\b(noon|midday|midnight)\b/);
  if (noonM && !digitMer) {
    clock = "12:00";
    exact = true;
    const p = noonM[1] === "midnight" ? "evening" : "afternoon";
    if (!parts.includes(p)) parts.push(p);
  } else if (digitMer) {
    const dm = parseDigitMer(digitMer[0]);
    clock = dm.valid ? normClock(dm.h, dm.m)
      : `${dm.h}:${String(dm.m).padStart(2, "0")}`;
    exact = true;
    if (!parts.includes(dm.part)) parts.push(dm.part);
  } else if (rel) {
    const mins = MIN[rel[1]];
    const hour = Number(D32_HOUR[rel[3]]);
    clock = rel[2] === "past" ? normClock(hour, mins) : normClock(hour - 1, 60 - mins);
    exact = true;
  } else if (halfHour) {
    clock = normClock(Number(D32_HOUR[halfHour[1]]), 30);
    exact = true;
  } else if (hundred) {
    clock = normClock(HOUR24[hundred[1]], 0);
    part24 = partOf24(HOUR24[hundred[1]]);
    exact = true;
  } else if (digitHundred && Number(digitHundred[1]) <= 23) {
    clock = normClock(Number(digitHundred[1]),
      digitHundred[2] ? (digitHundred[2] === "oh five" ? 5 : MIN[digitHundred[2]]) : 0);
    part24 = partOf24(Number(digitHundred[1]));
    exact = true;
  } else if (hNotation && Number(hNotation[1]) <= 23 &&
      (hNotation[2] === undefined || Number(hNotation[2]) < 60)) {
    clock = normClock(Number(hNotation[1]), Number(hNotation[2] ?? 0));
    part24 = partOf24(Number(hNotation[1]));
    exact = hNotation[2] !== undefined;
  } else if (hhmm && Number(hhmm[1].slice(-2)) < 60 && Number(hhmm[1].slice(0, -2)) <= 23) {
    clock = normClock(Number(hhmm[1].slice(0, -2)), Number(hhmm[1].slice(-2)));
    part24 = partOf24(Number(hhmm[1].slice(0, -2)));
    exact = true;
  } else if (digitPair && Number(digitPair[2]) < 60 && Number(digitPair[1]) <= 23) {
    clock = normClock(Number(digitPair[1]), Number(digitPair[2]));
    if (Number(digitPair[1]) >= 13 || Number(digitPair[1]) === 0 ||
        /^0\d$/.test(digitPair[1]))
      part24 = partOf24(Number(digitPair[1]));
    exact = true;
  } else if (hourMin) {
    const mins = hourMin[2] === "oh five" ? 5 : MIN[hourMin[2]];
    clock = normClock(HOUR24[hourMin[1]], mins);
    if (HOUR24[hourMin[1]] > 12 || HOUR24[hourMin[1]] === 0)
      part24 = partOf24(HOUR24[hourMin[1]]);
    exact = true;
  } else if (cm) {
    const h = HOUR24[cm[1]] ?? Number(cm[1]);
    clock = normClock(h, 0);
    if (cmExact) exact = true;
    if (h > 12 || h === 0 || /^0\d$/.test(cm[1])) {
      part24 = partOf24(h);
      exact = true;
    }
  }
  if (/\bat night\b/.test(x2) && !parts.includes("evening")) parts.push("evening");
  if (part24 && !parts.includes(part24)) parts.push(part24);
  const uniqParts2 = [...new Set(parts)];
  const partFinal = uniqParts2.length === 1 ? uniqParts2[0]
    : uniqParts2.length > 1 ? "both" : undefined;
  const ORD: Record<string, number> = {
    eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14,
    fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18,
    nineteenth: 19, twentieth: 20, "twenty first": 21,
    "twenty second": 22, "twenty third": 23, "twenty fourth": 24,
    "twenty fifth": 25, "twenty sixth": 26, "twenty seventh": 27,
    "twenty eighth": 28, "twenty ninth": 29, thirtieth: 30,
    "thirty first": 31,
  };
  const ORD_SRC =
    "eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|twenty first|twenty second|twenty third|twenty fourth|twenty fifth|twenty sixth|twenty seventh|twenty eighth|twenty ninth|thirtieth|thirty first";
  /* D-34: month + word-ordinal / abbreviated month dates are
     the same date component ("december seventeenth",
     "dec 17", "the 17th of december"). */
  const monthDate =
    x2.match(new RegExp(`\\b(?:december|dec) (${ORD_SRC}|\\d{1,2})(?:st|nd|rd|th)?\\b`)) ??
    x2.match(new RegExp(`\\b(${ORD_SRC}|\\d{1,2})(?:st|nd|rd|th)? of (?:december|dec)\\b`)) ??
    x2.match(/\b(\d{1,2}) (?:december|dec)\b/);
  const dateM = monthDate ?? x2.match(/\b(\d{1,2})(?:st|nd|rd|th)\b/);
  const ordM = x2.match(new RegExp(`\\b(${ORD_SRC})\\b`));
  const date = dateM
    ? (ORD[dateM[1]] ?? Number(dateM[1]))
    : ordM ? ORD[ordM[1]] : undefined;
  return { day, part: partFinal, clock, date, exact, week, rel: relTime };
};
const comboFits = (st: Combo): boolean =>
  !st.rel &&
  combos.some(
    (c) =>
      (!st.day || c.day === st.day) &&
      (!st.part || c.part === st.part) &&
      (!st.week || c.week === st.week) &&
      (!st.date || c.date === st.date) &&
      (!st.clock ||
        c.clock === st.clock ||
        /* a bare hour naming the offered hour ("at ten" for
           10:30, "at nine" for 9:15) is the same value; an
           exact stated minute ("1000", "ten hundred") is not */
        (!st.exact && st.clock.endsWith(":00") &&
          c.clock?.split(":")[0] === st.clock.split(":")[0])),
  );
if (valueBeat) {
  /* D-32 LOW widening, safe forms only: bare willingness
     ("keen", "I am down", "on board") is a clear affirmation;
     a benign place/channel complement normalised to "today"
     ("confirmed by email for Thursday", "sorted booking it
     online") names where/how, never a different value. */
  if (/^(?:i am |im |we are |i feel )?(keen|eager|down|game|on board|up for it|in for it|down for it|game on)( please)?$/.test(t))
    t = "yes";
  t = t.replace(/^(?:i am |im |we are )?(?:down|game|up for|in for|on board|keen|eager)(?: with| for)? ((?:thursday|wednesday|friday|today|tomorrow)(?: morning| afternoon)?|morning|afternoon)( please)?$/, "yes $1$2");
  t = t
    .replace(/\b(confirmed|booked|sorted|agreed|settled|decided|handled|planned|arranged|scheduled|reserved|booking|cancelling|moving|book|cancel|move)( it| that| this)? today (?=(?:for|on) (?:thursday|wednesday)\b)/g, "$1$2 ")
    .replace(/\b(morning|afternoon) today( please)?$/, "$1$2");
  /* D-33 outside-combo components + matching-value clears.
     A stated party size, named service, or week-offset day is
     a value component no chip offers, however it is phrased
     ("for two of us" must not read as the 2 p.m. clock, a
     checkup is a stated service like a blood test unless a
     check-up chip is on offer, "next/a week/thursday week"
     shifts the day) — it clarifies unless a marker + clear
     final supersedes it, or it is the action-timing tail
     ("sorted through moving it next week"). Matching stated
     values in any notation (half past ten = 10:30, the 17th =
     Thursday, digit 10 30) canonicalise to the offered value
     and commit; mismatching ones clarify in the full-value
     comparison below. */
  /* D-35 LOW: a "sharp" / "on the dot" final after a stated
     clock is emphasis, not a different value ("today at 3pm
     sharp", "book it at two pm sharp"). */
  /* D-36 LOW: word-clock sharp finals too ("ten thirty
     sharp / on the dot", "fourteen hundred sharp", "two in
     the afternoon sharp") — emphasis, not a different value. */
  t = t.replace(
    /\b(\d{1,2}(?:am|pm)|am|pm|oclock|o clock|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|hundred|morning|afternoon|evening|\d{1,2}h\d{2}|\d{3,4}|\d{1,2}) (?:sharp|on the dot)\b/g,
    "$1",
  );
  const cancelConfirmBeat =
    cancelOnOffer && !bookChip && moveChips === 0 && !slotChips &&
    choices.some((c) => /cancel it/i.test(c.label));
  /* D-39: repeated-day chant is a preference frame, not a
     plain object ("yes cancel it, friday friday friday"
     cancelled; "cancel it friday friday" too). Value-aware
     like every preference frame: a matching chant collapses
     to the single stated value and affirms/resolves, a
     non-offered chant clarifies, cancel-confirm never
     affirms on one. Runs before date canonicalisation, so
     a canonicalised date appositive ("cancel friday
     december eleventh" -> "cancel friday friday") is not
     mistaken for a spoken chant. A marker + clear final
     supersedes (the correction rewrite usually already
     resolved it). */
  {
    /* exact repeat only — "not thursday morning, thursday
       afternoon instead" states two distinct values, it is
       not a chant. */
    const chant = t.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow) (morning|afternoon|evening)(?: \1 \2)+\b/) ??
      t.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow)(?: \1)+\b/) ??
      t.match(/\b(morning|afternoon|evening)(?: \1)+\b/);
    if (chant && chant.index !== undefined &&
        !/\b(actually|wait|sorry|i mean|or rather|no wait)\b.*\b(yes|book it|move it|cancel it|thursday|wednesday|today|tomorrow|get someone)\b/
          .test(t.slice(chant.index + chant[0].length))) {
      const single = chant[2] ? `${chant[1]} ${chant[2]}` : chant[1];
      if (cancelConfirmBeat || !comboFits(statedCombo(single)))
        return null;
      t = t.slice(0, chant.index) + single + t.slice(chant.index + chant[0].length);
    }
  }
  const CLOCK_WORD: Record<string, string> = {
    "9:15": "nine fifteen", "10:30": "ten thirty", "2:00": "two",
    "11:00": "eleven", "3:00": "three", "10:00": "ten", "4:00": "four",
    "12:00": "twelve",
  };
  /* D-38 LOW: hrs/hr/h-suffixed digit clocks are the same
     exact clock component ("1030 hrs", "10:30 hrs" -> "10 30
     hrs", "1030h", Sam "1100 hrs" commit when matching;
     "1430 hrs" / "10 hrs" at a 10:30 confirm clarify).
     Normalise to the plain digit form and let the clock
     canonicalisation / full-value comparison judge it. */
  t = t
    .replace(/\b(\d{3,4}) ?(?:hrs|hr|h)\b/g, "$1")
    .replace(/\b(\d{1,2}) (\d{2}) ?(?:hrs|hr)\b/g, "$1 $2")
    .replace(/\b(\d{1,2}) ?(?:hrs|hr)\b/g, (_w, h) => `${h}00`)
    .replace(
      /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty) (?:hrs|hr)\b/g,
      (_w, h) => `${{ one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20 }[h as string]}00`,
    )
    .replace(/\b(ten thirty|nine fifteen) (?:hrs|hr)\b/g, "$1");
  const ORD_WORD: Record<string, number> = {
    eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14,
    fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18,
    nineteenth: 19, twentieth: 20, "twenty first": 21,
    "twenty second": 22, "twenty third": 23, "twenty fourth": 24,
    "twenty fifth": 25, "twenty sixth": 26, "twenty seventh": 27,
    "twenty eighth": 28, "twenty ninth": 29, thirtieth: 30,
    "thirty first": 31,
  };
  const ORD_WORD_SRC = Object.keys(ORD_WORD).join("|");
  /* D-34: a day named with a date that is not that day in the
     demo week ("wednesday december seventeenth", "thursday
     the eighteenth") states an inconsistent value — clarify,
     never canonicalise one half of it away. */
  const dayDateM =
    t.match(new RegExp(
      `\\b(thursday|wednesday|friday|today|tomorrow) (?:the )?(?:(?:december|dec) )?(${ORD_WORD_SRC}|\\d{1,2}(?:st|nd|rd|th))\\b`,
    )) ??
    t.match(new RegExp(
      `\\b(?:december|dec) (${ORD_WORD_SRC}|\\d{1,2})(?:st|nd|rd|th)? (thursday|wednesday|friday|today|tomorrow)\\b`,
    ));
  if (dayDateM) {
    const dayWord = DAY_DATE[dayDateM[1]] !== undefined ? dayDateM[1] : dayDateM[2];
    const dateWord = DAY_DATE[dayDateM[1]] !== undefined ? dayDateM[2] : dayDateM[1];
    const d = ORD_WORD[dateWord] ?? Number(dateWord.replace(/\D/g, ""));
    if (DAY_DATE[dayWord] !== d &&
        !/\b(actually|wait|sorry|i mean|or rather|no wait)\b.*\b(yes|book it|move it|cancel it|thursday|wednesday|today|tomorrow)\b/
          .test(t.slice((dayDateM.index ?? 0) + dayDateM[0].length)))
      return null;
  }
  /* D-34: month + word-ordinal / abbreviated-month dates
     canonicalise like digit dates ("december seventeenth" =
     Thursday, "december eleventh" = the existing Friday,
     "dec 17", "the 17th of december"). */
  t = t.replace(
    new RegExp(
      `\\b(?:on )?(?:the )?(?:december|dec) (${ORD_WORD_SRC}|\\d{1,2})(?:st|nd|rd|th)?\\b|\\b(?:on )?(?:the )?(${ORD_WORD_SRC}|\\d{1,2})(?:st|nd|rd|th)? of (?:december|dec)\\b|\\b(?:on )?(?:the )?(\\d{1,2})(?:st|nd|rd|th)\\b|\\b(?:on )?(\\d{1,2}) (?:december|dec)\\b`,
      "g",
    ),
    (whole, a, b, c, dgt) => {
      const raw = a ?? b ?? c ?? dgt;
      const d = ORD_WORD[raw] ?? Number(raw);
      const hit = combos.filter((x) => x.date === d && x.day);
      return hit.length >= 1 && new Set(hit.map((x) => x.day)).size === 1
        ? (hit[0].day as string)
        : whole;
    },
  );
  t = t.replace(
    new RegExp(`\\b(?:on )?(?:the )?(${ORD_WORD_SRC})\\b`, "g"),
    (whole, w) => {
      const hit = combos.filter((x) => x.date === ORD_WORD[w] && x.day);
      return hit.length >= 1 && new Set(hit.map((x) => x.day)).size === 1
        ? (hit[0].day as string)
        : whole;
    },
  );
  /* D-34: matching HHMM / hundred-form / 24-hour word clocks
     canonicalise to the offered clock word ("1030" at the
     10:30 confirm, "1400"/"fourteen hundred" at 2 p.m.,
     "1100" at the Friday 11 a.m. cancel, "1500"/"fifteen
     hundred" at the today-3 callback); mismatching ones stay
     stated and clarify in the full-value comparison. */
  t = t.replace(
    new RegExp(`\\b(?:noon|midday)\\b|\\b(?:${DIGIT_MER_SRC})\\b|\\b(?:five|ten|fifteen|twenty five|twenty|thirty five|thirty|forty five|forty|fifty five|fifty|quarter|half) (?:minutes )?(?:past|to) (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\\b|\\bhalf (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\\b|\\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty three|twenty two|twenty one|twenty) hundred(?: hours)?\\b|\\b\\d{1,2} hundred(?: (?:oh five|five|ten|fifteen|twenty five|twenty|thirty five|thirty|forty five|forty|fifty five|fifty))?\\b|\\b\\d{1,2} ?h ?\\d{2}\\b|\\b\\d{1,2}h\\b|\\b\\d{3,4}\\b|\\b\\d{1,2} \\d{2}\\b|\\b(?:thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty three|twenty two|twenty one|twenty) (?:oh five|five|ten|fifteen|twenty five|twenty|thirty five|thirty|forty five|forty|fifty five|fifty)\\b`, "g"),
    (whole) => {
      const st = statedCombo(whole);
      return st.clock && CLOCK_WORD[st.clock] &&
        combos.some((x) => x.clock === st.clock &&
          (!st.part || x.part === st.part))
        ? CLOCK_WORD[st.clock]
        : whole;
    },
  );
  /* a year after a canonicalised matching date names the
     same date ("december 17 2026" -> Thursday) */
  t = t.replace(/\b(thursday|wednesday|friday|today|tomorrow) 202[4-9]\b/g, "$1");
  /* bare 24-hour at-hour ("today at 15") names the offered
     hour like "at three" does */
  t = t.replace(/\bat (1[3-9]|2[0-3])\b(?!\s\d)/g, (whole, h) => {
    const word = Object.entries(D32_HOUR).find(([, v]) => Number(v) === Number(h) - 12)?.[0];
    return word && Number(h) <= 17 &&
      combos.some((x) => x.part === "afternoon" &&
        x.clock?.split(":")[0] === String(Number(h) - 12))
      ? `at ${word}`
      : whole;
  });
  /* D-35: word 24-hour at-hour naming the offered afternoon
     hour ("at fourteen" at the 2 p.m. confirm) likewise. */
  t = t.replace(
    /\bat (thirteen|fourteen|fifteen|sixteen|seventeen)\b/g,
    (whole, w) => {
      const h = { thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17 }[w as string] ?? 0;
      const word = Object.entries(D32_HOUR).find(([, v]) => Number(v) === h - 12)?.[0];
      return word && combos.some((x) => x.part === "afternoon" &&
        x.clock?.split(":")[0] === String(h - 12))
        ? `at ${word}`
        : whole;
    },
  );
  /* D-35 LOW: a bare matching clock ("half ten" canonicalised
     to "ten thirty") affirms the offered value at a yes beat;
     never at cancel-confirm, where naming the existing time
     does not affirm the cancel. */
  if (!cancelConfirmBeat && choices.some((c) => /^yes/i.test(c.label)) &&
      !choices.some((c) => c.slotId) &&
      !choices.some((c) => /^callback-/.test(c.tag ?? ""))) {
    const bare = Object.entries(CLOCK_WORD).find(([, w]) => w === t);
    if (bare && combos.some((x) => x.clock === bare[0])) t = `yes ${t}`;
  }
  /* D-39 LOW: a bare matching stated value at a yes beat
     affirms it ("thursday at ten thirty please", "ten
     thirty thursday please", "thursday morning please" at
     a Thursday-morning confirm clarified); a bare day or
     part alone stays ambiguous and keeps its handling. */
  if (!cancelConfirmBeat && choices.some((c) => /^yes/i.test(c.label)) &&
      !choices.some((c) => c.slotId) &&
      !choices.some((c) => /^callback-/.test(c.tag ?? "")) &&
      /^(?:(?:what|how) about )?(?:(?:thursday|wednesday|today|tomorrow)(?: (?:morning|afternoon)(?: at (?:ten thirty|nine fifteen|two|three|four|ten|eleven))?| at (?:ten thirty|nine fifteen|two|three|four|ten|eleven))?|(?:ten thirty|nine fifteen|two|three|four|ten|eleven) (?:thursday|wednesday)(?: (?:morning|afternoon))?|(?:morning|afternoon) (?:thursday|wednesday))(?: works(?: for (?:me|us))?| suits (?:me|us))?( please)?$/.test(t) &&
      comboFits(statedCombo(t)))
    t = `yes ${t}`;
  /* Default-clarify flip LOW: a bare soft/participle
     affirmation head at a yes beat is clear affirmation
     ("naturally", "willing", "settled", "handled", "fair
     enough", "good job", "cheers", "pencil me in"). */
  if (!cancelConfirmBeat && choices.some((c) => /^yes/i.test(c.label)) &&
      /^(?:naturally|exactly|precisely|willing|content|satisfied|comfortable|deal|settled|decided|handled|planned|arranged|scheduled|reserved|confirmed|booked|sorted|agreed|fair enough|good job|cheers|pencil me in|pencil us in)( please)?$/.test(t))
    t = "yes";
  if (combos.some((x) => x.clock === "11:00"))
    t = t.replace(/\bfriday at eleven (appointment|visit|booking|slot)\b/g, "friday $1");
  /* benign channel complement after the action ("book it and
     send a text") names how confirmation arrives, not a value */
  t = t.replace(
    /\b(book|move|cancel|confirm)( it| that| this)? and (?:send (?:me|us) (?:a )?(?:text|email|reminder|confirmation)|send a (?:text|email|reminder|confirmation)|text (?:me|us)|email (?:me|us))( please)?$/,
    "$1$2$3",
  );
  if (!cancelConfirmBeat) {
    /* lock-in / pencil-in / see-you naming the offered value
       affirm it; a different value still clarifies below */
    t = t
      .replace(/^(?:perfect|great|lovely|brilliant) see you ((?:thursday|wednesday)(?: morning| afternoon)?)( please)?$/,
        choices.some((c) => /^yes/i.test(c.label)) ? "yes $1" : "$1")
      .replace(/^lock in ((?:thursday|wednesday|today|tomorrow)(?: morning| afternoon)?|morning|afternoon)( please)?$/,
        choices.some((c) => /^yes/i.test(c.label)) ? "yes $1" : "$1")
      .replace(/^pencil me in for ((?:thursday|wednesday|today|tomorrow)(?: morning| afternoon)?|morning|afternoon)( please)?$/,
        choices.some((c) => /^yes/i.test(c.label)) ? "yes $1" : "$1");
    if (/^lock in( please)?$/.test(t) && choices.some((c) => /^yes/i.test(c.label)))
      t = t.replace(/^lock in/, "lock it in");
    /* bare offered value + for me/us affirms it at a yes beat */
    t = t.replace(
      /^((?:thursday|wednesday|today|tomorrow)(?: morning| afternoon)?|morning|afternoon) for (?:me|us)( please)?$/,
      choices.some((c) => /^yes/i.test(c.label)) ? "yes $1" : "$1 for me",
    );
  }
  /* D-36: a marker final naming a different action than this
     beat offers never supersedes ("do as you please, actually
     move it" at book-confirm, "back to you, actually book it"
     at cancel-confirm) — audited across every guard that
     consults supersededAfter, not only the deference leak. */
  const wrongActionFinal = (s: string): boolean => {
    const seg = s.replace(/^.*?\b(?:actually|wait|sorry|i mean|or rather|no wait)\b/, "");
    if (/\b(do not|dont|not|never) (?:book|move|cancel)\b/.test(seg)) return false;
    return (
      (/\bcancel (?:it|that|this)\b/.test(seg) && !cancelOnOffer) ||
      (/\bmove (?:it|that|this)\b/.test(seg) && moveChips === 0) ||
      (/\bbook (?:it|that|this)\b/.test(seg) && !bookChip && !slotChips &&
        !choices.some((c) => c.tag === "callback-book")) ||
      (/\bget someone\b/.test(seg) &&
        !choices.some((c) => c.tag === "handoff-accept" || c.tag === "callback-help" ||
          /person|someone/i.test(c.label)))
    );
  };
  const supersededAfter = (idx: number): boolean =>
    /\b(actually|wait|sorry|i mean|or rather|no wait)\b.*\b(yes|book it|move it|cancel it|thursday|wednesday|today|tomorrow|get someone|\d{3,4}|ten thirty|nine fifteen|half (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve))\b/.test(t.slice(idx)) &&
    !wrongActionFinal(t.slice(idx));
  /* D-36 LOW: stacked negated days before a clear stated
     final ("not friday, not monday, thursday morning book
     it") reject only the negated values; the final stated
     value must fit an offered combo on its own. */
  /* D-39 LOW: at a slot beat a bare sub-part preference
     picks its part chip ("early morning" / "late
     afternoon"); a negated relative-time final before a
     clear stated final rejects only that time ("not
     tonight, thursday morning book it"). */
  if (choices.some((c) => c.slotId))
    t = t.replace(/^(?:early|late|mid) (morning|afternoon)( please)?$/, "$1$2");
  {
    const rn = t.match(/^not (?:tonight|yesterday|this morning|this afternoon|this evening|this week|end of (?:the )?day|first thing) (.+)$/);
    if (rn && comboFits(statedCombo(rn[1])) &&
        !/\b(tonight|yesterday|this morning|this afternoon|this evening|end of (?:the )?day|first thing)\b/.test(rn[1]))
      t = rn[1];
  }
  for (let pass = 0; pass < 3; pass++) {
    const nm = t.match(/^not (monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow)( morning| afternoon| evening)? (.+)$/);
    if (!nm) break;
    const restSt = statedCombo(nm[3]);
    if (!((restSt.day || restSt.part || restSt.clock) && comboFits(restSt) &&
        restSt.day !== nm[1]))
      break;
    t = nm[3];
  }
  /* D-36: an approximator final after a stated value is a
     hedge, however phrased ("ten thirty something" booked the
     exact 10:30; ish / or-so / give-or-take already clarified
     via the hedge lexicon). A marker + clear final supersedes. */
  const approxM = t.match(
    /\b(?:ten thirty|nine fifteen|half (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen) hundred|\d{1,2} hundred|\d{3,4}|\d{1,2}h\d{2}|thursday|wednesday|friday|monday|tuesday|today|tomorrow|morning|afternoon|evening|eleven|twelve|ten|nine|three|four|two|one|\d{1,2}(?:am|pm)) (?:something|ish|or so|or something|give or take|more or less|approx|approximately|or thereabouts|thereabouts)\b/,
  );
  if (approxM && approxM.index !== undefined && !supersededAfter(approxM.index))
    return null;
  const timingTail =
    /\b(?:through|by|via|after|once|following) \w+ing (?:it|that|this)(?: today| tomorrow| next week)?( please)?$/.test(t);
  /* D-34: party arithmetic forms are the same component —
     plus-forms ("for me plus one/two", "plus my husband"),
     pronoun + number ("for us three", "we two", "them
     three"), extra/additional person forms, and any party
     statement beyond the single-person offer ("for me",
     "just myself") clarifies. */
  const partyM = t.match(
    /\b(?:for (?:the )?(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+) of (?:us|them|you)|(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+) of us|for both of (?:us|them)|both of us|for all of (?:us|them)|all of us|for (?:one|two|three|four|five|six|seven|eight|nine|ten|\d+) (?:people|person|persons|patients|adults|children|kids|guests)|party of (?:one|two|three|four|five|six|seven|eight|nine|ten|\d+)|for (?:me|us) and (?:my|the|a|an|one|two|three|\d+) \w*|for us both|plus (?:one|two|three|four|five|six|seven|eight|nine|ten|\d+|me|us|them|him|her|a|an|the|my|our|his|her|their|someone|somebody|anyone|guest|friend|partner)|(?:for )?(?:us|we|them|you) (?:one|two|three|four|five|six|seven|eight|nine|ten|\d+)\b|(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+) (?:people|persons|guests|adults|children|kids|patients)\b|for (?:two|three|four|five|six|seven|eight|nine|ten|\d+)(?: please| thursday| wednesday| friday| morning| afternoon| today| tomorrow|$)|(?:an?|one) (?:extra|additional|more) (?:person|guest|seat|chair|place|spot|one)|(?:extra|additional) (?:person|guest|seat|chair|place|spot)|bringing (?:someone|somebody|a|an|my|the) \w+|and (?:one|two|three|\d+) (?:more|other|extra)|me and (?:one|two|three|\d+) (?:other|more|others))\b/,
  );
  if (partyM && partyM.index !== undefined && !supersededAfter(partyM.index))
    return null;
  const chipText = choices.map((c) => `${c.label} ${c.reply}`.toLowerCase().replace(/-/g, " ")).join(" ");
  const serviceM = t.match(
    /\b(check up|checkup|blood test|eye test|hearing test|dental cleaning|dental check up|vaccination|vaccine|physio|physiotherapy|x ray|ultrasound|consultation)\b/,
  );
  if (serviceM && serviceM.index !== undefined &&
      !chipText.includes(serviceM[1]) &&
      !(serviceM[1] === "checkup" && chipText.includes("check up")) &&
      !supersededAfter(serviceM.index))
    return null;
  /* D-34: offsets beyond one week are the same component at
     any distance — in/after N weeks/months/years, N
     weeks/months + day, the <day/week/month> after (next),
     next/last month/year, a fortnight, plural-day counts
     ("two thursdays from now"), and a non-December month
     name all shift the offered day and clarify. */
  const weekM = t.match(
    /\b(?:next|following|coming|last) (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month|year|fortnight)\b|\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday) (?:week|next week|after next|fortnight)\b|\ba week (?:on )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|\bweek on (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|\b(?:in a week|a week from now|a week later)\b|\b(?:in|after) (?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+|a couple of|a few|several|some) (?:weeks?|months?|years?|fortnights?|days)\b|\b(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+|a couple of|a few|several) (?:weeks?|months?|years?) (?:on |from )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow|now|later|time)\b|\b(?:the )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month|year|day) after(?: next| that| this| tomorrow)?\b|\b(?:one|two|three|four|five|six|\d+) (?:mondays|tuesdays|wednesdays|thursdays|fridays|saturdays|sundays) (?:from now|away|later|hence)\b|\bfortnight\b|\bnew year\b|\b(?:january|february|april|june|july|august|september|october|november)\b|\b(?:in|on) (?:march|may)\b|\b(?:march|may) \d{1,2}\b|\b\d{1,2} (?:march|may)\b/,
  );
  if (weekM && weekM.index !== undefined && !timingTail &&
      !supersededAfter(weekM.index))
    return null;
  /* D-32 rather / preferably / preference finals, extended
     D-33 to every preference frame (ideally / if possible /
     by/for choice / first choice / my pick / suits-works
     best / given the choice / would choose-pick / in
     preference): the final segment wins at EVERY beat — the
     D-32 guard only reached neg/cancel by accident of the
     smuggled-day rule, so choice/best/pick finals naming a
     non-offered value committed there. A stated value
     matching a chip resolves to that chip (distinct
     alternative) or affirms the offered value ("ideally
     Thursday morning" at a Thursday-morning confirm); a
     value with no chip on offer clarifies, whatever affirmed
     before it. At cancel-confirm a preference final never
     affirms the cancel — naming Friday prefers the existing
     appointment, so it clarifies. */
  const VAL =
    "(?:(?:thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow)(?: (?:morning|afternoon|evening))?(?: at (?:ten thirty|nine fifteen|two thirty|ten|three|four|two|eleven|nine|twelve))?|morning|afternoon|evening|ten thirty|nine fifteen|three|ten|four|eleven)";
  const POLITE = "(?: please| thanks| thank you)?";
  /* D-34: all-day / all-<value> finals and heart/vote/
     hands-down/leaning frames are the same preference class
     at every beat ("friday all day" at cancel/neg/slot
     committed; matching "my heart says thursday morning",
     "thursday morning gets my vote / hands down" affirm). */
  /* D-36: ONE preference-frame source for the final-segment
     guard and the residual guard below. The lists had drifted
     apart, so "friday is my day / has my vote" clarified at
     confirm/move/handoff only by accident of the smuggled-day
     rule and committed the offered value at slot/neg/cancel,
     where an earlier stated value filled the combo first.
     Is-my-day / has-my-vote / takes-it / carries-the-day /
     vote-goes-to / every-single-time and the audited frames
     are value-aware at EVERY beat symmetrically: matching
     affirms/resolves, non-offered clarifies, cancel-confirm
     never affirms. */
  /* D-38: unknown-frame preference tails (energy / vibes /
     mood / squad / world / everything) and only / nothing-but
     heads join the same source — a matching frame affirms or
     resolves ("thursday morning vibes only", "only thursday
     morning", neg "today energy"), a non-offered one clarifies
     at every beat, and cancel-confirm never affirms on one
     ("only friday" / "friday world" cancelled the Friday
     appointment because only/world/everything are benign
     residue tokens and the Friday object exemption ate the
     preference final). */
  /* D-39: evaluative/vocative tails join the same source —
     a value + evaluative frame ("friday baby/great/perfect/
     love", stacked/intensified, "friday is great") is a
     preference final, value-aware at every beat: matching
     affirms/resolves ("thursday morning baby/great/perfect"
     standalone too), non-offered clarifies, cancel-confirm
     never affirms (the plain-object test was before-only,
     so "yes cancel it, friday baby" cancelled). */
  const EVAL =
    "(?:baby|love|darling|honey|sweetie|dear|gorgeous|beautiful|great|perfect|lovely|wonderful|amazing|brilliant|fantastic|awesome|excellent|superb|splendid|terrific|fabulous|marvellous|marvelous|delightful|pleasant|cracking|ace|magic|grand|sweet|neat|ideal|cool|stellar|outstanding|incredible|phenomenal|sensational|dreamy|good|nice|best|favourite|favorite)";
  const PREF_TAIL =
    `(?:(?:is )?(?:so |really |very |totally |absolutely |just )?${EVAL}(?: (?:so|really|very))?(?: ${EVAL})*|for preference|in preference|by choice|for choice|ideally|preferably|if possible|all day every day|all day(?: long)?|whole day|full day|entire day|all the way baby|all the way|every single time|every time|hands down|if i had my way|is where my heart is|gets my vote|has my vote|is my day|is my jam|is my vibe|is my thing|is king|is queen|or bust|takes it|takes the day|carries the day|is my leaning|is my preference|is my favourite|is my favorite|is my first choice|is my choice|is my pick|through and through|through thick and thin|any day|is the one(?: for (?:me|us))?|wins|for the win|gets my backing|has my backing|is my winner|is the winner|all the time|day in day out|(?:morning )?noon and night|forever|for life|vibes only|vibes|vibe|energy|mood|squad|world|everything|only)`;
  const PREF_HEAD =
    "(?:go team|team|long live|nothing but|only|my heart says|heart says|my vote goes to|vote goes to|my vote is|vote is|i vote for|i vote|leaning|i lean toward|i lean towards|lean toward|lean towards|my favourite is|my favorite is|my money is on|money is on|my moneys on|my heart is set on|heart is set on|heart set on|my mind is set on|mind is set on|mind set on)";
  const ratherM =
    t.match(new RegExp(`^(.*?)\\b(${VAL}) rather(?: than (?:${VAL}))?${POLITE}$`)) ??
    t.match(new RegExp(`^(.*?)\\brather (${VAL})${POLITE}$`)) ??
    t.match(new RegExp(`^(.*?)\\b(${VAL}) ${PREF_TAIL}${POLITE}$`)) ??
    t.match(new RegExp(`^(.*?)\\ball (${VAL})${POLITE}$`)) ??
    t.match(new RegExp(`^(.*?)\\b(?:preferably|ideally) (${VAL})${POLITE}$`)) ??
    t.match(new RegExp(`^(.*?)\\b(?:my )?(?:preference|first choice|choice|pick) (?:is |for )?(${VAL})${POLITE}$`)) ??
    t.match(new RegExp(`^(.*?)\\b(${VAL}) (?:is )?(?:my )?(?:first choice|choice|pick)${POLITE}$`)) ??
    t.match(new RegExp(`^(.*?)\\b(${VAL}) would be my (?:first )?choice${POLITE}$`)) ??
    t.match(new RegExp(`^(.*?)\\b(?:given the choice|if i had my way|if it were up to me) (${VAL})${POLITE}$`)) ??
    t.match(new RegExp(`^(.*?)\\bi (?:would )?(?:prefer|choose|pick) (${VAL})${POLITE}$`)) ??
    t.match(new RegExp(`^(.*?)\\b${PREF_HEAD} (${VAL})${POLITE}$`)) ??
    t.match(new RegExp(`^(.*?)\\b(${VAL}) (?:suits me (?:best|better)|works (?:best|better)(?: for me)?)${POLITE}$`));
  if (ratherM) {
    const valPhrase = ratherM[2].trim();
    const st = statedCombo(valPhrase);
    const prefix = ratherM[1].trim();
    if (cancelConfirmBeat) return null;
    if (!((st.day || st.part || st.clock) && comboFits(st) && combos.length > 0))
      return null;
    const fitting = combos.filter(
      (c) => (!st.day || c.day === st.day) && (!st.part || c.part === st.part) &&
        (!st.clock || c.clock === st.clock),
    );
    const hourWord = Object.entries(D32_HOUR).find(
      ([, v]) => v === fitting[0]?.clock?.split(":")[0],
    )?.[0];
    const resolved =
      st.day && !st.part && !st.clock && fitting.length === 1 && hourWord &&
      choices.some((c) => /^callback-/.test(c.tag ?? ""))
        ? `${valPhrase} at ${hourWord}`
        : valPhrase;
    const prefixSt = statedCombo(prefix);
    const prefixFitting = combos.filter(
      (c) => (!prefixSt.day || c.day === prefixSt.day) &&
        (!prefixSt.part || c.part === prefixSt.part) &&
        (!prefixSt.clock || c.clock === prefixSt.clock),
    );
    const distinctAlternative =
      (prefixSt.day || prefixSt.part || prefixSt.clock) &&
      comboFits(prefixSt) &&
      prefixFitting.every((c) => !fitting.includes(c));
    if (distinctAlternative || !prefix ||
        /^(no|not|never|dont|do not|please|actually|wait|sorry|i mean|or rather)$/.test(prefix))
      t = choices.some((c) => /^yes/i.test(c.label)) &&
          !choices.some((c) => c.slotId) &&
          !choices.some((c) => /^callback-/.test(c.tag ?? ""))
        ? `yes ${resolved}`
        : resolved;
    else if (/\b(yes|yeah|yep|sure|book|move|cancel|get someone|confirm|perfect|great|okay|fine)\b/.test(prefix))
      t = `${prefix} ${resolved}`;
    else if (/^(thursday|wednesday|today|tomorrow|morning|afternoon)( morning| afternoon)?( at (?:ten|three|four|two|eleven))?$/.test(prefix))
      t = choices.some((c) => /^yes/i.test(c.label)) &&
          !choices.some((c) => c.slotId) &&
          !choices.some((c) => /^callback-/.test(c.tag ?? ""))
        ? `yes ${resolved}`
        : resolved;
    else return null;
  }
  /* D-34 residual preference/duration guard: an all-day
     duration or heart/vote preference naming a non-offered
     value clarifies wherever it sits, not only as the final
     segment ("friday all day, yes book it"); a matching one
     already resolved above, and a marker + clear final
     supersedes. */
  const prefResidual =
    t.match(new RegExp(`\\b(${VAL}) ${PREF_TAIL}\\b`)) ??
    t.match(new RegExp(`\\b${PREF_HEAD} (${VAL})\\b`)) ??
    t.match(new RegExp(`\\b(${VAL}) rather\\b`)) ??
    t.match(new RegExp(`\\b(?:preferably|ideally) (${VAL})\\b`));
  if (prefResidual && prefResidual.index !== undefined) {
    const st = statedCombo(prefResidual[1]);
    if ((cancelConfirmBeat || !comboFits(st)) &&
        !supersededAfter(prefResidual.index))
      return null;
  } else if (/\b(?:all day|whole day|full day|entire day)\b/.test(t)) {
    const idx = t.search(/\b(?:all day|whole day|full day|entire day)\b/);
    if (!supersededAfter(idx)) return null;
  }
  /* D-37 structural residual close: the final stated day
     wins, whatever frame carries it. "team friday" was
     outside the preference source, team/friday are benign
     tokens, and statedCombo read only the FIRST day — so at
     slot/neg an earlier offered value filled the combo and
     the rejected final committed, and at cancel-confirm the
     Friday object exemption ate it (now in the PREF source).
     Any later distinct day that is not negated/excepted, a
     source object ("move friday to thursday morning"), or
     bare timing "today" is a stated final value: a
     non-offered final clarifies, and two distinct offered
     days with no marker/rather/preference resolution are
     ambiguous and clarify. Marker finals keep final-wins. */
  {
    const dayToks = [...t.matchAll(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow)\b/g)]
      .map((m) => ({ day: m[1], index: m.index ?? 0 }));
    const kept = dayToks.filter((d, i) => {
      const before = t.slice(Math.max(0, d.index - 28), d.index);
      const after = t.slice(d.index + d.day.length, d.index + d.day.length + 32);
      if (/\b(not|no|never|rather than|besides|without|except|instead of|cant|cannot|dont|wont|no way)\b[^.]*$/.test(before) &&
          !/\b(actually|wait|sorry|i mean|or rather)\b[^.]*$/.test(before)) return false;
      const segEnd = i < dayToks.length - 1 ? dayToks[i + 1].index : d.index + 48;
      if (/\b(?:ruled out|dead|toast|history|write off|aside|excluded|off the|no good|impossible|unavailable|doesnt work|wont work|cant work|isnt working|doesnt suit|wont suit)\b/
          .test(t.slice(d.index + d.day.length, segEnd))) return false;
      if (cancelOnOffer && i === dayToks.length - 1 &&
          /^\s+(?:appointment|visit|booking|slot)\b/.test(after)) return false;
      /* D-38: the source-object exemption is for a move-class
         source ("move friday to thursday morning"); a cancel
         verb naming two days ("cancel friday thursday",
         "cancel friday and thursday") states both, and the
         final day wins — it cancelled the Friday appointment
         because the first day was exempted and statedCombo
         read only it. */
      if (/\b(?:move|change|reschedule|shift)(?: my| the| your| our)?\s*$/.test(before) &&
          i < dayToks.length - 1) return false;
      if (/\b(?:cancel|scrap|drop)(?: my| the| your| our)?\s*$/.test(before) &&
          i < dayToks.length - 1 &&
          /^\s+(?:(?:morning|afternoon|evening|appointment|visit|booking|slot) )?to\b/.test(after))
        return false;
      if (d.day === "today" && i < dayToks.length - 1 &&
          !/^\s+(?:morning|afternoon|evening|at)\b/.test(after)) return false;
      return true;
    });
    const distinct = [...new Set(kept.map((d) => d.day))];
    if (distinct.length >= 2) {
      const last = kept[kept.length - 1];
      const partAfter = (d: { day: string; index: number }) =>
        t.slice(d.index + d.day.length).match(/^\s+(morning|afternoon|evening)\b/)?.[1];
      const fitsDay = (d: { day: string; index: number }) =>
        combos.some((c) => c.day === d.day &&
          (!partAfter(d) || c.part === partAfter(d)));
      const markerBetween = /\b(actually|wait|sorry|i mean|or rather|no wait|no)\b/
        .test(t.slice(kept[0].index, last.index));
      if (!supersededAfter(last.index) &&
          (!fitsDay(last) ||
            (!markerBetween && kept.slice(0, -1).some((d) => d.day !== last.day && fitsDay(d)))))
        return null;
    }
  }
  /* D-38 HIGH: at cancel-confirm a stated Friday affirms
     ONLY as the plain cancel object ("cancel friday",
     "cancel it friday", "cancel it on friday", "cancel the
     friday appointment", "the friday appointment, cancel
     it", "friday cancellation please") — Friday inside any
     other segment or frame ("only friday", "friday world",
     "all friday everything", "nothing but friday", bare
     "friday, yes cancel it", "move friday to thursday
     morning") is a preference final for the existing
     appointment and clarifies, whatever benign tokens carry
     it. A marker + clear cancel final supersedes. */
  if (cancelConfirmBeat) {
    for (const m of t.matchAll(/\bfriday\b/g)) {
      const idx = m.index ?? 0;
      const before = t.slice(0, idx);
      const after = t.slice(idx + "friday".length);
      /* D-39: the plain-object test is exact on BOTH sides —
         after Friday only an object complement may follow
         (morning / at eleven / appointment / one / polite),
         so an evaluative/vocative or any other benign tail
         ("friday baby/love you/great please", a chant) is
         not the plain object. A canonicalised date
         appositive ("cancel friday december eleventh" ->
         "cancel friday friday") stays plain. */
      const afterPlain =
        /^(?: friday)?(?: (?:morning|afternoon|evening))?(?: (?:at )?(?:eleven|11))?(?: (?:appointment|visit|booking|slot|cancellation|one))?(?: (?:please|thanks|thank you|now|then))*$/.test(after);
      const plainObject =
        (afterPlain && /\bfriday\s*$/.test(before)) ||
        (afterPlain &&
          /\b(?:cancel|cancelling|canceling|scrap|scrapping|drop|dropping|bin|ditch|remove|delete|call off|get rid of)(?: it| that| this)?(?: (?:my|the|your|our) (?:appointment|visit|booking|slot))?(?: on)?(?: my| the| your| our)?(?: at (?:eleven|11)(?: hundred)?)?\s*$/.test(before)) ||
        (/^\s+(?:appointment|visit|booking|slot|cancellation)\b/.test(after) &&
          (/^\s+(?:appointment|visit|booking|slot|cancellation)(?: please| thanks| thank you)?$/.test(after) ||
            /^\s+(?:appointment|visit|booking|slot|cancellation)(?: yes)?(?: please)? (?:cancel|scrap|drop) (?:it|that|this)(?: please| thanks| thank you)?$/.test(after)));
      if (!plainObject && !supersededAfter(idx)) return null;
    }
  }
  /* D-38 benign-token audit: a bare trailing hour word/digit
     after an affirmation/action/value is a stated clock
     component like "at <hour>" ("book it twelve/eleven/
     five", "cancel it ten", "get someone twelve" committed
     any offered slot because hour words are benign residue).
     It must name an offered combo's hour; a marker + clear
     final supersedes. A lone hour with no affirmation
     context keeps its existing clarify/resolve handling. */
  {
    const bareHour = t.match(
      /\b(?:yes|yeah|yep|sure|book|move|cancel|confirm|get someone|thursday|wednesday|today|tomorrow|morning|afternoon|friday|it|that|this)\s+(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2})(?: please| thanks| thank you)?$/,
    );
    if (bareHour && bareHour.index !== undefined &&
        !/\b(?:at|for|in|on|to|from|plus|and|or|not|no|never|before|after|until|by)\s*$/.test(
          t.slice(0, bareHour.index + bareHour[0].length - bareHour[1].length)) &&
        !supersededAfter(bareHour.index)) {
      const hour = D32_HOUR[bareHour[1]] ?? bareHour[1].replace(/^0/, "");
      if (!combos.some((c) => c.clock?.split(":")[0] === hour))
        return null;
    }
  }
  /* D-37: any remaining digit-meridiem clock that does not
     fit an offered combo clarifies wherever it sits (a
     matching one canonicalised above); a marker + clear
     final supersedes, a negated clock is rejected material. */
  for (const m of t.matchAll(new RegExp(`\\b(?:${DIGIT_MER_SRC})\\b`, "g"))) {
    const idx = m.index ?? 0;
    const dm = parseDigitMer(m[0]);
    const clockStr = dm.valid ? `${dm.h % 12 === 0 ? 12 : dm.h % 12}:${String(dm.m).padStart(2, "0")}` : "";
    const fits = dm.valid && combos.some((c) => c.clock === clockStr && c.part === dm.part);
    if (!fits && !supersededAfter(idx) &&
        !/\b(not|no|never|dont)\s+(?:at\s+)?$/.test(t.slice(Math.max(0, idx - 12), idx)))
      return null;
  }
  /* D-34: a run-together digit token that did not
     canonicalise to the offered clock ("1045" at 10:30,
     "1099", a reference number at a value beat) is a stated
     component no chip offers — clarify, never commit past it. */
  /* D-35: an invalid stated clock ("10h99", "25 30", "24h00"
     naming no offered value) or a bare quarter-hour with no
     past/to ("quarter nine" — never guess which side) is a
     component no chip offers. */
  const badClock = t.match(/\b(\d{1,2}) ?h ?(\d{2})\b|\b(\d{1,2}) (\d{2})\b/);
  if (badClock && badClock.index !== undefined) {
    const bh = Number(badClock[1] ?? badClock[3]);
    const bm = Number(badClock[2] ?? badClock[4]);
    if ((bh > 23 || bm >= 60) && !supersededAfter(badClock.index))
      return null;
  }
  const quarterHour = t.match(/\bquarter (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/);
  if (quarterHour && quarterHour.index !== undefined &&
      !supersededAfter(quarterHour.index))
    return null;
  const digitTok = t.match(/\b\d{3,4}\b/);
  if (digitTok && digitTok.index !== undefined && !supersededAfter(digitTok.index))
    return null;
  /* D-32 full-value mismatch + relative/person components.
     D-34: a bare stated clock/date/day/part is its own
     context ("1045" alone at the slot beat clarifies). */
  const stated0 = statedCombo(t);
  const context =
    /\b(yes|yeah|yep|sure|book|booking|booked|move|moving|cancel|cancelling|keep|reserve|confirm|confirmed|decided|sorted|agreed|settled|arranged|good|fine|okay|ready|keen|eager|down|game|get someone|call|calling|thursday|wednesday|today|tomorrow|morning|afternoon|friday|doctor|dentist|nurse)\b/.test(t) ||
    !!(stated0.clock || stated0.date || stated0.day || stated0.part || stated0.week || stated0.rel);
  if (context) {
    const st = statedCombo(t);
    const handoffBeat = choices.some((c) => /^handoff-/.test(c.tag ?? ""));
    if (handoffBeat && st.day === "today" && !st.part && !st.clock) st.day = undefined;
    if (st.day === "today" && !st.clock &&
        /^(confirmed|booked|sorted|agreed|settled|decided|handled|planned|arranged|scheduled|reserved|organised|organized|finalised|finalized|resolved|completed|taken care of)\b.*\btoday( please)?$/.test(t))
      st.day = undefined;
    /* D-30 clear semantics preserved: a completed-action
       report ("already moved it to Friday afternoon") and an
       action-timing tail ("sorted through cancelling it
       tomorrow morning", "organised by booking it today")
       name when the action happens, not a different offered
       value. */
    if (/\balready (?:moved|shifted|cancelled|canceled|booked|rescheduled|changed|scrapped|dropped|postponed|deferred) (?:it|that|this)\b/.test(t) ||
        /\b(?:through|by|via|after|once|following) \w+ing (?:it|that|this) (?:today|tomorrow)(?: morning| afternoon)?(?: please)?$/.test(t)) {
      st.day = undefined; st.part = undefined; st.clock = undefined; st.date = undefined;
      st.week = undefined; st.rel = undefined;
    }
    /* the existing Friday appointment named as the cancel
       object at the move/cancel choice beat is this beat's
       value, not a smuggled day (part/clock must still fit
       Friday 11 a.m.). */
    if (st.day === "friday" && cancelOnOffer &&
        /\b(cancel|cancelling|scrap|scrapping|drop|bin|ditch)\b/.test(t) &&
        (!st.part || st.part === "morning") && (!st.clock || st.clock === "11:00") &&
        (!st.date || st.date === 11)) {
      st.day = undefined; st.part = undefined; st.clock = undefined; st.date = undefined;
    }
    if ((st.day || st.part || st.clock || st.date || st.week || st.rel) && !comboFits(st)) return null;
    /* a named person is a component no chip offers */
    if (/\b(doctor|dr|dentist|nurse|professor) (?!please\b|is\b|will\b|can\b|said\b|says\b|team\b|clinic\b|office\b|reception\b)[a-z]+\b/.test(t) ||
        /\bwith (?!thursday\b|wednesday\b|today\b|tomorrow\b|morning\b|afternoon\b|that\b|this\b|it\b|me\b|us\b|the\b|my\b|your\b|reception\b|clinic\b|moving\b|cancelling\b|booking\b|keeping\b)[a-z]+( please)?$/.test(t))
      return null;
    /* relative direction names a different value unless it
       names the offered slot (earlier = the sooner chip) */
    const wedChip = choices.some((c) => c.slotId === "wed-am");
    if (/\b(earlier|later)\b/.test(t) &&
        (!wedChip || /\b(thursday|friday|morning|afternoon)\b/.test(t) || /\blater\b/.test(t)) &&
        /\b(book|move|cancel|shift|push|pull|bring|decided|sorted|confirmed|agreed|yes|thursday|friday|morning|afternoon)\b/.test(t))
      return null;
    if (/\b(?:pushing|pulling|push|pull|bringing|bring|moving|move|shifting|shift) (?:it |that |this )?(?:back|forward)\b/.test(t) ||
        /\b(?:after|before) (?:thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow|morning|afternoon|evening|lunch|the weekend|next week)\b/.test(t) &&
          /\b(book|move|cancel|decided|sorted|confirmed|agreed|yes|get someone)\b/.test(t))
      return null;
  }
}
/* D-31 smuggled modifier, by class: a different object/
   place (other/another/different + any noun), a
   non-offered day/time (Monday/Tuesday/Friday/Saturday/
   Sunday as a time, yesterday, tonight, evening, next/
   last week/month/year, a later date, until <anything>),
   a negated affirming verb (without/not/never/rather
   than/instead of + verb), a different person/place
   (for someone else, somewhere else, down the road, in a
   name), or a deferral (later). The existing appointment
   named by its day ("cancel my Friday appointment") is
   the object itself at a cancel/move beat, not a smuggled
   time, and is removed before the day test. */
const smuggled = (tail: string): boolean => {
  const x = cancelMoveChip
    ? tail.replace(/\b(?:the |my |your |our )?(?:monday|tuesday|friday|saturday|sunday) (?:appointment|visit|booking|slot)\b/g, "the appointment")
    : tail;
  return (
    /\b(other|another|different)\b/.test(x) ||
    /\b(monday|tuesday|saturday|sunday)\b/.test(x) ||
    (!cancelMoveChip && /\bfriday\b/.test(x)) ||
    (/\b(yesterday|tonight|evening|midnight|noon|midday)\b/.test(x) &&
      !/\balready (?:cancelled|canceled|moved|booked|shifted|scrapped|rescheduled|changed)\b/.test(x)) ||
    /\b(next|last|coming) (month|year)\b/.test(x) ||
    (/\b(next|last|coming) week\b/.test(x) && moveChips === 0) ||
    /\b(next|following) (patient|person|caller|visitor|client|customer|slot|appointment|one|day|time)\b/.test(x) ||
    /\b(until|till)\b/.test(x) ||
    /\b(?:without|rather than|instead of|no longer) \w+ing\b/.test(x) ||
    /\b(?:not|never) (?:to \w+|\w+ing)\b/.test(x) ||
    /\b(against|pending|whatever|somewhere else|elsewhere|down the road|later date|another time|some other|private clinic|different name)\b/.test(x) ||
    /\bfor (someone|somebody|anyone|anybody|him|her|them)\b/.test(x) ||
    /\bfor (my|his|her|their|our) (?!appointment\b|slot\b|booking\b|visit\b|diary\b|calendar\b)\w+\b/.test(x) ||
    /\bfor the (?!morning\b|afternoon\b|slot\b|appointment\b|booking\b|visit\b|day\b|time\b|one\b|thursday\b|wednesday\b|today\b|tomorrow\b)(next |other |following )?\w+\b/.test(x) ||
    /\bin (?:my|his|her|their|your) \w+ name\b/.test(x) ||
    /\bunder a (?:different|new|other) name\b/.test(x) ||
    /\b(a|one|two|few|several) (days|weeks|months) (from now|later|time)\b/.test(x) ||
    /\blater\b/.test(x) ||
    (/\bearlier\b/.test(x) && !choices.some((c) => c.slotId === "wed-am")) ||
    /\b(?:pushing|pulling|push|pull|bringing|bring|moving|move|shifting|shift) (?:it |that |this )?(?:back|forward)\b/.test(x) ||
    /\b(?:after|before) (?:thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow|morning|afternoon|evening|lunch)\b/.test(x) ||
    /\b(doctor|dr|dentist|nurse|professor) (?!please\b|is\b|will\b|can\b|said\b|says\b|team\b|clinic\b)[a-z]+\b/.test(x) ||
    (!callbackBeat && (() => {
      const hm = x.match(/\bat (eleven|twelve|one|three|four|five|six|seven|eight|9|11|12|1|3|4|5|6|7|8)\b/);
      if (!hm) return false;
      const hour = D32_HOUR[hm[1]] ?? hm[1];
      return !combos.some((c) => c.clock?.split(":")[0] === hour);
    })())
  );
};
/* D-31 instead-value final: a stated value marked
   "instead" after an affirmation, or naming a value with
   no chip on offer at this beat, rejects the affirmed
   value and clarifies ("yes book it, Friday instead",
   "yes move it, Thursday afternoon instead" at a
   move-confirm with no afternoon chip). A counter-offer
   naming a distinct chip on offer still resolves ("not
   Thursday morning, Thursday afternoon instead", "no,
   tomorrow morning instead"), as does a marker + clear
   final after it. */
if (valueBeat) {
  /* D-32: clock-bearing instead counter-offer ("tomorrow
     at ten instead") resolves the distinct chip. */
  const clockInstead = t.match(/^(.*?)\b((?:today|tomorrow|thursday|wednesday)(?: morning| afternoon)? at (?:ten thirty|nine fifteen|ten|three|four|two)) instead( please)?$/);
  if (clockInstead && comboFits(statedCombo(clockInstead[2]))) {
    if (/^(|no|not|never|could we do|can we do|how about|what about)$/.test(clockInstead[1].trim()))
    t = clockInstead[2];
    else if (/\b(yes|book|move|cancel|today|tomorrow|thursday)\b/.test(clockInstead[1]))
    return null;
  }
  const im = t.match(/\b(thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow|morning|afternoon|ten|three|four|two|nine)( morning| afternoon)? instead\b/) ??
    t.match(/\binstead (?:of )?(thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow|morning|afternoon)\b/);
  if (im && im.index !== undefined) {
    const val = im[1];
    const part = (im[2] ?? "").trim();
    const prefix = t.slice(0, im.index).trim();
    const after = t.slice(im.index + im[0].length).trim();
    const markerFinal = /\b(actually|wait|sorry|i mean|or rather|no wait)\b.*\b(yes|book it|move it|cancel it|thursday|wednesday|today|tomorrow)\b/.test(after);
    const chipOnOffer =
      (val === "thursday" && part === "morning" && choices.some((c) => c.slotId === "thu-am")) ||
      (val === "thursday" && part === "afternoon" && choices.some((c) => c.slotId === "thu-pm")) ||
      (val === "morning" && choices.some((c) => c.slotId === "thu-am")) ||
      (val === "afternoon" && choices.some((c) => c.slotId === "thu-pm")) ||
      (val === "wednesday" && choices.some((c) => c.slotId === "wed-am")) ||
      ((val === "today" || val === "tomorrow") &&
        choices.some((c) => new RegExp(val, "i").test(c.label))) ||
      ((val === "three" || val === "four" || val === "ten") &&
        choices.some((c) => new RegExp(val === "three" ? "3:00" : val === "four" ? "4:00" : "10:00").test(c.label)));
    const counterOffer =
      chipOnOffer &&
      (!prefix ||
        /\b(no|not|never|dont|do not|rather)\b/.test(prefix) ||
        /^(thursday|wednesday|morning|afternoon|today|tomorrow)( morning| afternoon)?$/.test(prefix));
    const insteadOfAsserted =
      /^instead of\b/.test(im[0]) &&
      choices.some((c) => c.slotId) &&
      /\b(thursday|wednesday|morning|afternoon)\b/.test(after);
    if (!markerFinal && !counterOffer && !insteadOfAsserted &&
        (/\b(monday|tuesday|friday|saturday|sunday)\b/.test(val) ||
         /\b(yes|yeah|yep|sure|perfect|great|ok|okay|fine|agreed|confirmed|sorted|book|move|cancel|today|tomorrow|thursday|wednesday|morning|afternoon|three|four|ten)\b/.test(prefix) ||
         !chipOnOffer))
      return null;
  }
}
/* D-31 deference / same-as / third-party-pass finals: the
   caller hands the choice to someone else ("your choice",
   "you pick", "pick for me", "any of them is fine"), asks
   for an unstated prior arrangement ("same person as last
   time", "same as usual", "like last time", "as before"),
   or passes the value to a third party ("pass it to the
   next person") — none of these states this beat's value,
   so they clarify at every beat (handoff and negotiation
   included, where the keep-final scope does not reach).
   A marker + clear final after them supersedes. */
if (valueBeat) {
  /* D-32: deference and same-as generalised by class (any
     time/whichever/works-for-you; same <any noun> as last…,
     usual/regular <any noun>), and the let-it-slide/pass
     withdrawal family, clarify at every beat.
     D-38: boss deference joins the family — second-person
     authority attribution ("you are the boss", "boss
     decides") and a bare boss final segment clarify at
     every beat; "boss" as address inside clear speech
     ("yes boss book it", "boss, yes book it") is not a
     final segment and still commits. A marker + clear
     final supersedes, as with every deference form.
     D-39: the whole authority-noun family (captain /
     manager / king / queen / chief / leader / director /
     …) — benign address nouns plus a decide/choose verb,
     let-<authority>-decide, you-are-the-<authority>, the
     authority's call, and a bare authority final segment
     clarify at every beat; address inside clear speech
     ("yes captain/chief/manager book it") still commits. */
  const leak =
    /\b(let (?:it|that|this|things) (?:slide|pass|ride|rest|drop)|leave (?:it|that|this) (?:slide|pass|ride|rest)|give (?:it|that|this)(?: one)? a (?:miss|pass|skip|rest|break)|pass on (?:it|that|this|thursday|wednesday|friday|today|tomorrow)|(?:pass|skip|miss|leave) (?:this|that) (?:time|one|round|turn)|(?:sit|bow|opt|count|sign|book) (?:me|us|this|that|it)?(?: one)? ?out|sit (?:this|that|it)(?: one)? out|give (?:it|this|that)(?: one| round)? a (?:bye|miss|pass|skip)|take a rain check|rain check|as you (?:see fit|think best|think fit|see best|wish|prefer|like|want|decide|choose|reckon)|however you (?:see fit|think best|like|want|prefer)|whatever you (?:see fit|think best|think is best)|do what you (?:see fit|think best)|you think best|in your hands|your hands|you know best|(?:any|anything|either|any one) will do|like before|just like before|as you wish|whatever you reckon|(?:over|back) to (?:you|the (?:boss|chief|captain|manager|king|queen|leader|director|supervisor|governor|president|principal|commander|general|colonel|sergeant|officer|master|lord|lady|dealer|judge|head honcho|big cheese))(?: entirely| then| now| completely| totally| fully| altogether)?|your (?:move|turn|lead)(?: entirely| then| now| completely| totally| fully| altogether)?|(?:you are|youre)(?: the| my| our)? (?:boss|chief|captain|manager|king|queen|leader|director|supervisor|governor|president|principal|commander|general|colonel|sergeant|officer|master|lord|lady|dealer|judge|head honcho|big cheese)|(?:the |big )?(?:boss|chief|captain|manager|king|queen|leader|director|supervisor|governor|president|principal|commander|general|colonel|sergeant|officer|master|lord|lady|dealer|judge|head honcho|big cheese)(?: man|lady|woman)? (?:decides|decided|chose|chooses|choose|will decide|can decide|should decide|to decide|has spoken|knows best|says so|makes the call|calls the shots|is in charge|rules)|let (?:the )?(?:boss|chief|captain|manager|king|queen|leader|director|supervisor|governor|president|principal|commander|general|colonel|sergeant|officer|master|lord|lady|dealer|judge|head honcho|big cheese) (?:decide|choose|pick|call it)|(?:the )?(?:boss|chief|captain|manager|king|queen|leader|director|supervisor|governor|president|principal|commander|general|colonel|sergeant|officer|master|lord|lady|dealer|judge|head honcho|big cheese)s (?:call|choice|decision)|as (?:the )?(?:boss|chief|captain|manager|king|queen|leader|director|supervisor|governor|president|principal|commander|general|colonel|sergeant|officer|master|lord|lady|dealer|judge|head honcho|big cheese) (?:wishes|says|decides)|(?:the |big )?(?:boss|chief|captain|manager|king|queen|leader|director|supervisor|governor|president|principal|commander|general|colonel|sergeant|officer|master|lord|lady|dealer|judge|head honcho|big cheese)(?: man|lady|woman)?(?=(?: please| thanks| thank you)?$)|do as you (?:please|wish|like)(?: entirely| then| now| completely| totally| fully| altogether)?|as you please|(?:the )?floor is yours|ball is in your court|(?:the )?ball is yours|you drive|you are driving|(?:you )?take the wheel|captains call|(?:the )?dealer decides|you be the judge|after you|lead the way|same again|any (?:time|day|slot|one) you (?:like|want|prefer|choose)|any (?:time|day|slot|one|of (?:them|those|these)) (?:is |are )?(?:fine|good|ok|okay|works)(?: for you| for me)?|any of (?:them|those|these) works(?: for you)?|(?:pick|choose|select) (?:whichever|whatever|any(?: one| time| day| slot)?)|whichever (?:one )?(?:you (?:like|want|prefer|choose)|works|suits)|whatever (?:works|suits)(?: for you)?|your (?:pick|shout)|either way(?: is)? (?:fine|good|ok|okay)|i am easy|not fussed|no strong preference|same \w+ as (?:the |my )?(?:last|usual|before|previous)|same as (?:the |my )?(?:last|usual|before|previous)(?: \w+)?|like (?:my |the )?last \w+|(?:the|my|our) (?:usual|regular|normal|standard|routine|customary) \w+|(?:usual|regular) (?:one|doctor|dentist|nurse|person|time|slot|day|appointment|visit)|my regular \w+|up to you|your choice|your decision|your call|dealers choice|dealer choice|surprise me|you pick|pick for me|you choose|choose for me|you decide|decide for me|whatever you (?:think|prefer|decide|like|want)|whichever you (?:prefer|like|want|choose)|whatever suits you|whatever is easiest(?: for you)?|leave it (?:to|with) you|i will leave it (?:to|with) you|any of (?:them|those|these)(?: is| are)? (?:fine|good|ok|okay)|either (?:one|of them|of those)(?: is)? (?:fine|good|ok|okay|suits me)|both (?:are )?(?:fine|good|ok|okay)|any (?:one )?is fine|i dont mind(?: which)?|no preference(?: at all)?|i trust your (?:judgement|judgment)|same (?:person|doctor|dentist|nurse|slot|time|day|appointment|setup|arrangement|one) as (?:last time|usual|before|last visit)|same as (?:usual|before|last time|last visit)|like last (?:time|visit)|as before|as usual|the usual arrangement|whoever i had before|same setup|pass (?:it|that|this|my slot|my place) to (?:the )?(?:next|another|someone|somebody|whoever)|give (?:it|my slot|my place) (?:to|away)|hand (?:my slot|my place|it) to (?:someone|somebody|another|the next)|let (?:my|another|someone|somebody|the next) \w+ (?:take|have) (?:it|my slot|my place)|someone else can (?:use|have|take) it|offer it to whoever|my \w+ can have it|my \w+ needs it more|let another \w+ have my (?:place|slot))\b/;
  const lm = t.match(leak);
  if (lm && lm.index !== undefined) {
    const after = t.slice(lm.index + lm[0].length);
    if (!/\b(actually|wait|sorry|i mean|or rather|no wait)\b.*\b(yes|book it|move it|cancel it|thursday|wednesday|today|tomorrow|get someone|someone)\b/.test(after))
      return null;
  }
}
/* D-31 general action smuggle: an affirming action verb
   carrying a smuggled modifier clarifies even with no
   affirmation head ("book it on Monday", "move it to the
   other clinic", "cancel the other appointment", "book
   it without …"). A marker + clear final after the
   modifier supersedes; the existing Friday appointment
   named as the object at a cancel/move beat is exempt
   inside smuggled(). */
if (valueBeat) {
  const am = t.match(/\b(book|booking|move|moving|cancel|cancelling|canceling|keep|keeping|reserve|reserving|confirm|confirming|shift|shifting|scrap|scrapping|change|changing|reschedule|rescheduling)\b/);
  if (am && am.index !== undefined) {
    const rest = t.slice(am.index + am[0].length).trim();
    if (smuggled(rest) &&
        !/\b(actually|wait|sorry|i mean|or rather|no wait)\b.*\b(yes|book it|move it|cancel it|thursday|wednesday|today|tomorrow)\b/.test(rest))
      return null;
  }
}
/* D-34: willingness heads are the verb + pronoun +
   particle class (count/sign/lock/book/pencil/slot/write/
   add/put + me/us + in/up/down), not only count-me-in /
   sign-me-up — a wrong-action or wrong-value tail clarifies
   at confirm/cancel/move, bare and right-action forms
   commit ("count us in to move it" at book-confirm,
   "lock me in to book it" at cancel-confirm). */
const SOFT_HEAD =
  "all set|i am in|im in|we are in|all in|lock in|up for|in for|on board|signed up|signed off|wrapped up|slotted in|inked in|pencilled in|penciled in|in the diary|put in the diary|dealt with|seen to|(?:count|sign|lock|book|pencil|slot|write|add|tee|chalk|pop|squeeze|ink|mark|note|jot|register|enrol|enroll|put) (?:me|us) (?:in|up|down)|lock (?:it|that|this) in|done deal|green light|thumbs up|ready|willing|prepared|keen|glad|pleased|content|happy|delighted|thrilled|eager|satisfied|comfortable|chuffed|overjoyed|fine|okay|ok|perfect|great|sure|certain|confident|set|good|cool|amazing|sweet|neat|ideal|lovely|brilliant|fantastic|awesome|wonderful|excellent|grand|splendid|superb|terrific|fabulous|marvellous|marvelous|delightful|pleasant|cracking|ace|magic|alright|sealed|closed|logged|recorded|filed|processed|down|game|open";
const headRe = new RegExp(
  `\\b(confirmed|booked|sorted(?: out)?|agreed|settled|included|listed|approved|decided|resolved|concluded|determined|finalised|finalized|organised|organized|planned|handled|completed|fixed|arranged|scheduled|reserved|saved|secured|locked|pinned|noted|marked|added|registered|enrolled|accepted|taken care of|done|finished|${SOFT_HEAD})\\b`,
  "g",
);
const softRe = new RegExp(`^(${SOFT_HEAD})$`);
const PLACE =
  "(?:the |our |my )?(?:reception|clinic|front desk|desk|office|phone|text|email|online|person|receptionist|team|staff|doctor|dentist|nurse|surgery)";
const VALUE =
  "(?:thursday|wednesday|today|tomorrow)(?: morning| afternoon)?(?: at (?:ten thirty|nine fifteen|ten|three|four|two))?|(?:morning|afternoon)";
for (let hm = valueBeat ? headRe.exec(t) : null; hm; hm = headRe.exec(t)) {
  const prefix = t.slice(0, hm.index).trim();
  let tail = t.slice(hm.index + hm[0].length).trim();
  tail = tail
    .replace(/( (please|thanks|thank you|now|then|today|quickly|promptly|already|finally))+$/, "")
    .trim();
  if (!tail) { if (hm[0] === "closed" && prefix) return null; continue; }
  const isSoft = softRe.test(hm[0]);
  /* "sorted and confirmed for Thursday": the next head owns
     the tail; "done and dusted/done" is the benign idiom. */
  if (/^(and|then) (confirmed|booked|sorted|agreed|settled|decided|handled|planned|completed|fixed|arranged|scheduled|reserved|done|finished)\b/.test(tail))
    continue;
  /* Soft heads in idioms with no substantive complement
     ("good stuff", "happy days", "sure thing", "good
     morning", "ready when you are") are not tail-bearing
     affirmations; only a complement tail (to/for/at/
     with/in/on/by/over/through/about + …) or a tail
     carrying an action/smuggled modifier is guarded. */
  if (isSoft &&
      !/^(to|for|at|with|in|on|by|over|through|via|about|against|instead|without|not|never|down for|up for)\b/.test(tail) &&
      !smuggled(tail) &&
      !/\b(book|move|cancel|keep|shift|scrap|change|reschedule|booking|moving|cancelling|keeping)\b/.test(tail))
    continue;
  if (smuggled(tail)) return null;
  const benignTail =
    /^(out|deal|and dusted|and done|for me|for us|ahead|in advance|with that|with it|with this|delivered|and delivered|thing|stuff|days|job|news|one)$/.test(tail) ||
    /* locked in / pinned down / wrapped up particles — but
       done/finished in is the exhaustion final, never benign */
    (/^(in|up|down|on)$/.test(tail) && !/^(done|finished)$/.test(hm[0])) ||
    new RegExp(`^(?:with|for|on|at|in for|down for|up for) (?:${VALUE})$`).test(tail) ||
    new RegExp(`^(?:${VALUE})$`).test(tail) ||
    new RegExp(`^(?:${VALUE}) (?:yes|count (?:me|us) in|sign (?:me|us) up|lock (?:me|us|it) in|go ahead)$`).test(tail) ||
        new RegExp(`^(?:${VALUE}) today$`).test(tail) ||
        new RegExp(`^today (?:for|on) (?:${VALUE})$`).test(tail) ||
    /* D-31 benign place/channel complements, alone or with
       a stated offered value in either order ("confirmed
       at reception", "sorted with the clinic", "agreed
       over the phone", "confirmed by text", "booked in
       for Thursday", "confirmed for Thursday at
       reception") — they name where/how, never a different
       action, person or value. */
    new RegExp(`^(?:at|with|over|by|through|via|in|on) ${PLACE}$`).test(tail) ||
    new RegExp(`^(?:for|on) (?:${VALUE}) (?:at|with|over|by|through|via) ${PLACE}$`).test(tail) ||
    new RegExp(`^(?:at|with|over|by|through|via) ${PLACE} (?:for|on) (?:${VALUE})$`).test(tail) ||
    /^(in|into|on|to) (my|the|your) (diary|calendar|book|schedule|list|agenda)$/.test(tail) ||
    /^(it|that|this|that one|this one|the one|the appointment|my appointment|the slot|the booking|the visit)$/.test(tail) ||
    new RegExp(`^(?:it|that|this)(?: for| on)? (?:${VALUE})$`).test(tail) ||
    /^to (go ahead|go|proceed|continue|attend|come|come in|show up|be there)$/.test(tail) ||
    /^(yes|yeah|yep|count (?:me|us) in|sign (?:me|us) up|lock (?:me|us|it) in|go ahead|perfect|great)$/.test(tail) ||
    /* set/put aside for me is the reserve idiom, not a
       removal qualifier */
    /^(it|that|this|thursday|wednesday)( morning| afternoon)? aside for (me|us)$/.test(tail) ||
    (choices.some((c) => c.tag === "handoff-accept") &&
      /^(?:to )?(?:get someone|speak to a person|talk to a person|for a person)$/.test(tail));
  if (benignTail) continue;
  const otherTail =
    /\b(against|instead|different|another|other|pending|whatever|someone else|somebody else|anyone else|moved on|write off|lost cause|ship has sailed|at the door|giving up|give up|handing over|hand over|passed it on|passing it on)\b/.test(tail) ||
    /\bfor (someone|somebody|anyone|anybody|him|her|them)\b/.test(tail);
  if (otherTail) return null;
  const tailCancel =
    /\b(cancelling|canceling|cancelled|canceled|cancellation|scrapping|scrapped|binning|binned|ditching|ditched|dropping|dropped|calling off|called off|get rid of|getting rid of|cancel|scrap|bin|ditch)\b/.test(tail);
  const tailMove =
    /\b(moving|moved|shifting|shifted|rescheduling|rescheduled|postponing|postponed|deferring|deferred|delaying|delayed|swapping|swapped|adjusting|adjusted|rearranging|rearranged|pushing|pushed|pulling|pulled|changing|changed|a move|a change|move|shift|reschedule|postpone|change|swap|adjust|rearrange|defer|delay)\b/.test(tail);
  const tailBook =
    /\b(booking|booked|keeping|kept|confirming|reserving|book|keep|reserve|confirm)\b/.test(tail);
  const classes = [tailCancel, tailMove, tailBook].filter(Boolean).length;
  const prefixBook = /\bbook it\b/.test(prefix);
  const prefixMove = /\bmove it\b/.test(prefix);
  const prefixCancel = /\bcancel it\b/.test(prefix);
  const slotStated = /\b(thursday|wednesday|morning|afternoon|ten thirty|nine fifteen)\b/.test(tail);
  /* D-31: the affirming tail must also be clean — after
     the affirming verb/object only a benign complement
     (offered value, place/channel, for me/us, diary,
     particle) may follow. smuggled() above voids the
     named modifier classes; this whitelist voids any
     other substantive remainder the matcher does not
     understand ("to book it at the hospital", "booking
     it in a hurry" clarifies rather than guesses). */
  const cleanAffirmTail = new RegExp(
    `^(?:days |stuff |thing )?(?:already )?(?:to |through |by |via |after |once |following |before |with |on |in favour of |in favor of )?(?:\\w+ly )?(?:cancelling|canceling|cancelled|canceled|cancellation|scrapping|scrapped|binning|binned|ditching|ditched|dropping|dropped|calling off|called off|get rid of|getting rid of|moving|moved|shifting|shifted|rescheduling|rescheduled|postponing|postponed|deferring|deferred|delaying|delayed|swapping|swapped|adjusting|adjusted|rearranging|rearranged|pushing|pushed|pulling|pulled|changing|changed|booking|booked|keeping|kept|confirming|reserving|cancel|scrap|bin|ditch|drop|move|shift|reschedule|postpone|change|swap|adjust|rearrange|defer|delay|book|keep|reserve|confirm|a move|a change|a cancellation)(?: it| that| this| everything| things| that one| this one| the one| the appointment| my appointment| your appointment| the slot| the booking| the visit| the friday appointment| my friday appointment| that appointment| this appointment)?(?: up| out| down| in| on| back| away| off| over| forward)?(?: (?:for|on|at|to) (?:${VALUE}|friday(?: morning| afternoon)?)| (?:${VALUE})| (?:at|with|over|by|through|via|in|on) ${PLACE}| for (?:me|us)| (?:in|into|on|to) (?:my|the|your) (?:diary|calendar|book|schedule|list|agenda)| as is| yesterday| next week)?$`,
  ).test(tail);
  if (
    classes === 1 &&
    cleanAffirmTail &&
    ((tailCancel && cancelOnOffer && !prefixBook && !prefixMove) ||
      (tailMove && moveChips > 0 && (moveChips === 1 || slotStated) &&
        !prefixBook && !prefixCancel) ||
      (tailBook && bookChip && !cancelMoveChip && !prefixMove && !prefixCancel))
  )
    continue;
  return null;
}
  return t;
}

"use client";

/* ---------- Speech matcher: TIGHT WHITELIST (user decision
   Dec 12, 2026, ~3:31 p.m. EST: "Tight whitelist, verify once,
   freeze") ----------

   History: the previous matcher committed by token overlap plus
   ~27 rounds of enumerated rejection/hedge guards (D-13–D-39) and
   a default-clarify flip that failed verification three times —
   each fresh unseen probe found new rejection phrasings that
   committed bookings/cancels (latest: 63 wrong commits). This
   module replaces that machinery wholesale with the opposite
   architecture:

   VOICE COMMITS ONLY ON AN EXACT WHITELISTED FORM. The whole
   normalised utterance (edge politeness stripped) must equal one
   of a small set of exact, unambiguous clear forms generated for
   the choices on offer at this beat: bare affirmations, exact
   value statements matching an offered value (day+part, exact
   clock, slot ordinal, callback time), exact action+value
   forms, exact handoff forms, exact case-reference digits, and
   the exact chip label/reply text. EVERYTHING else clarifies
   (returns null): any negation, hedge, conditional, rejection,
   deference, idiom, extra clause, mismatched value, unknown
   frame, or trailing qualifier. A clarifying outcome is always
   safe; a wrong commit is the only serious failure. Tap chips
   are the primary path; voice is a bonus.

   Because matching is whole-utterance equality against forms
   built from the offered choices, no guard enumeration is
   needed: "yes book it, passing on thursday" cannot match
   because no whitelist form contains those extra words, and
   "no thanks" cannot smuggle a yes because edge stripping
   leaves "no", which only ever matches an explicit decline
   choice. If a form would map to two choices with different
   effects, it clarifies instead of guessing.

   Non-matcher behaviour is untouched: transcript capture,
   listening/talk timers, the 60 s cap, chip behaviour, ticket
   filing and exports live elsewhere and are unchanged. */

import type { Choice } from "./scenarios";

/* Normalisation: case, apostrophes and punctuation only. No
   stopword removal, no stemming, no fuzzy scoring — every word
   the caller said must be accounted for by the whitelist form. */
const normSpeech = (s: string): string =>
  s
    .toLowerCase()
    .replace(/'/g, "")
    .replace(/(\d)(am|pm)\b/g, "$1 $2")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/* Edge politeness only: "please" / "thanks" / greetings may be
   stripped from the very start or end of the utterance. They can
   never smuggle negation — "no thanks" strips to "no", "yes
   please" to "yes". Medial words are never stripped. */
const EDGE_FILLER = new Set(["please", "thanks", "thank", "you", "hi", "hello", "hey"]);
function stripEdgeFiller(t: string): string {
  const words = t.split(" ").filter(Boolean);
  while (words.length > 1 && EDGE_FILLER.has(words[0])) words.shift();
  while (words.length > 1 && EDGE_FILLER.has(words[words.length - 1])) words.pop();
  return words.join(" ");
}

/* The offered values, keyed by slot id. Clocks are exact: the
   stated clock must be the offered clock, word or digit form. */
type SlotValue = { day: string; part: string; clocks: string[] };
const SLOT_VALUES: Record<string, SlotValue> = {
  "thu-am": {
    day: "thursday",
    part: "morning",
    clocks: ["ten thirty", "10 30", "10 30 am", "10 30 a m", "ten thirty am", "half past ten"],
  },
  "thu-pm": {
    day: "thursday",
    part: "afternoon",
    clocks: ["two", "2", "2 pm", "2 p m", "2 00 pm", "2 00 p m", "two pm", "two oclock", "2 oclock", "two oclock pm"],
  },
  "wed-am": {
    day: "wednesday",
    part: "morning",
    clocks: ["nine fifteen", "9 15", "9 15 am", "9 15 a m", "nine fifteen am"],
  },
};
/* Sam's existing appointment, the thing a cancel acts on. */
const EXISTING: SlotValue = {
  day: "friday",
  part: "morning",
  clocks: ["eleven", "11", "11 am", "11 a m", "eleven am", "eleven oclock"],
};

const HOUR_WORDS: Record<string, string> = {
  "1": "one", "2": "two", "3": "three", "4": "four", "5": "five",
  "6": "six", "7": "seven", "8": "eight", "9": "nine", "10": "ten",
  "11": "eleven", "12": "twelve",
};
const DIGIT_WORDS: Record<string, string> = {
  "0": "zero", "1": "one", "2": "two", "3": "three", "4": "four",
  "5": "five", "6": "six", "7": "seven", "8": "eight", "9": "nine",
};

/* Exact value phrases for one offered value: day+part, day+clock,
   and the bare clock (the caller drops bare clocks that are not
   unique across the choices on offer — see below). */
function valuePhrases(v: SlotValue): { full: string[]; clocks: string[] } {
  const full = [`${v.day} ${v.part}`];
  for (const c of v.clocks) {
    full.push(`${v.day} at ${c}`, `${v.day} ${c}`);
  }
  full.push(`${v.day} ${v.part} at ${v.clocks[0]}`);
  return { full, clocks: v.clocks };
}

/* Callback-negotiation values are read from the chip label
   ("Yes — today at 3:00 p.m. works", "Tomorrow at 10:00 a.m.
   instead") so the whitelist always tracks the offered time. */
function negotiationValue(label: string): SlotValue | null {
  const m = normSpeech(label).match(/\b(today|tomorrow) at (\d{1,2}) (\d{2}) (a m|p m)\b/);
  if (!m) return null;
  const [, day, h, min, meridiem] = m;
  const hourWord = HOUR_WORDS[h] ?? h;
  const clocks = [
    `${h} ${meridiem}`,
    `${h} ${meridiem.replace(" ", "")}`,
    `${hourWord} ${meridiem.replace(" ", "")}`,
    hourWord,
    h,
  ];
  if (min === "00") clocks.push(`${h} 00 ${meridiem}`, `${h} 00 ${meridiem.replace(" ", "")}`);
  else clocks.push(`${hourWord} ${min}`, `${h} ${min}`);
  return { day, part: meridiem === "a m" ? "morning" : "afternoon", clocks };
}

/* Bare affirmations — the tight list. No evaluative or idiom
   heads ("sounds perfect", "sure thing", "great") commit. */
const AFFIRMATIONS = [
  "yes",
  "confirm",
  "confirmed",
  "thats right",
  "thats correct",
  "correct",
  "yes thats right",
  "yes thats correct",
];

const ORDINALS = ["first", "second", "third", "fourth"];

/* Build the exact whitelist forms for every choice on offer.
   Returns form -> choices; the caller clarifies on any form
   that maps to choices with different effects. */
function whitelistForms(choices: Choice[]): Map<string, Choice[]> {
  const forms = new Map<string, Choice[]>();
  const add = (choice: Choice, ...phrases: string[]) => {
    for (const p of phrases) {
      const key = stripEdgeFiller(normSpeech(p));
      if (!key) continue;
      const list = forms.get(key) ?? [];
      if (!list.includes(choice)) list.push(choice);
      forms.set(key, list);
    }
  };

  /* Bare clocks / day+part "one" forms are only whitelisted when
     they pick out exactly one of the choices on offer. */
  const valueOf = (c: Choice): SlotValue | null =>
    (c.slotId && SLOT_VALUES[c.slotId]) ||
    (c.offeredSlotId && SLOT_VALUES[c.offeredSlotId]) ||
    (c.tag === "callback-agree" || c.tag === "callback-alt"
      ? negotiationValue(c.label)
      : null) ||
    null;
  const values = choices.map(valueOf);
  const clockOwners = new Map<string, number>();
  const partOwners = new Map<string, number>();
  const distinctValues = new Map<string, SlotValue>();
  for (const v of values) if (v) distinctValues.set(`${v.day}|${v.part}|${v.clocks[0]}`, v);
  for (const v of distinctValues.values()) {
    for (const c of v.clocks) clockOwners.set(c, (clockOwners.get(c) ?? 0) + 1);
    partOwners.set(v.part, (partOwners.get(v.part) ?? 0) + 1);
  }
  /* A confirm beat is a move beat when any chip on it says move
     (the other chip is "Yes, that's perfect" either way). */
  const beatIsMove = choices.some((c) => /\bmove\b/.test(normSpeech(c.label)));

  choices.forEach((choice, index) => {
    /* The exact chip text always commits that chip — saying the
       words on the button is choosing the button. */
    add(choice, choice.label, choice.reply);

    const v = values[index];
    const label = normSpeech(choice.label);

    /* Case-reference beat: exact digit/word forms only. Hearing
       both candidates or neither clarifies by construction. */
    if (choice.caseRef) {
      const digits = choice.caseRef.split("");
      const last = digits[digits.length - 1];
      add(
        choice,
        choice.caseRef,
        digits.join(" "),
        digits.map((d) => DIGIT_WORDS[d]).join(" "),
        last,
        DIGIT_WORDS[last],
        `it ends in ${last}`,
        `it ends in ${DIGIT_WORDS[last]}`,
        `ends in ${last}`,
        `ends in ${DIGIT_WORDS[last]}`,
        `the last digit is ${last}`,
        `the last digit is ${DIGIT_WORDS[last]}`,
        `last digit ${DIGIT_WORDS[last]}`,
      );
      return;
    }

    /* Handoff beat: exact forms only. */
    if (choice.tag === "handoff-accept") {
      add(
        choice,
        "yes",
        "speak to a person",
        "talk to a person",
        "speak with a person",
        "talk with a person",
        "human",
        "a human",
        "get someone",
        "get someone on the line",
        "yes get someone on the line",
        "a person",
        "person",
      );
      return;
    }
    if (choice.tag === "handoff-decline") {
      add(choice, "no", "no thanks", "keep going", "lets keep going", "no lets keep going");
      return;
    }

    /* Callback negotiation: agree / alternative / decline. */
    if (choice.tag === "callback-decline") {
      add(choice, "no callback needed", "no callback", "no thanks", "no callback thanks");
      return;
    }
    if (choice.tag === "callback-agree" || choice.tag === "callback-alt") {
      if (v) {
        const { full, clocks } = valuePhrases(v);
        add(choice, ...full);
        for (const c of clocks) {
          if (clockOwners.get(c) === 1) add(choice, c, `${v.day} at ${c}`);
        }
        add(choice, `${v.day} ${v.part}`);
        if (choice.tag === "callback-alt") {
          for (const f of full) add(choice, `${f} instead`);
          add(choice, "instead");
        } else {
          add(choice, ...AFFIRMATIONS, `${v.day} at ${v.clocks[0]} works`);
        }
      }
      return;
    }

    /* Callback scene (simulated callback call). */
    if (choice.tag === "callback-confirm") {
      add(
        choice,
        ...AFFIRMATIONS,
        "that time still works",
        "yes that time still works",
        "that time works",
        "it still works",
        "still works",
      );
      return;
    }
    if (choice.tag === "callback-change") {
      add(
        choice,
        "no i need a different time",
        "i need a different time",
        "a different time",
        "different time",
        "change the time",
        "i need to change the time",
        "another time",
      );
      return;
    }
    if (choice.tag === "callback-book") {
      const thu = SLOT_VALUES["thu-am"];
      const { full } = valuePhrases(thu);
      add(choice, "book it", "yes book it", "book");
      for (const f of full) add(choice, `book ${f}`, `yes book ${f}`);
      return;
    }
    if (choice.tag === "callback-help") {
      add(
        choice,
        "i need help with something else",
        "help with something else",
        "something else",
        "i need help",
      );
      return;
    }

    /* Cancel choice (Sam's branch beat). */
    if (choice.action === "cancel") {
      add(
        choice,
        "cancel",
        "cancel it",
        "yes cancel it",
        "could you cancel it",
        "can you cancel it",
        `cancel ${EXISTING.day}`,
        `cancel my ${EXISTING.day} appointment`,
        `cancel the ${EXISTING.day} appointment`,
        "cancel my appointment",
        "cancel the appointment",
      );
      return;
    }

    /* Slot choice (Maya / Jordan / Sam move branch): exact value,
       ordinal, and exact action+value forms. */
    if (choice.slotId && v) {
      const { full, clocks } = valuePhrases(v);
      add(choice, ...full);
      for (const c of clocks) if (clockOwners.get(c) === 1) add(choice, c);
      if (partOwners.get(v.part) === 1) {
        add(choice, `the ${v.part} one`, `${v.part} one`);
      }
      const ordinal = ORDINALS[index];
      if (ordinal) {
        add(choice, ordinal, `the ${ordinal}`, `${ordinal} one`, `the ${ordinal} one`);
      }
      if (index === choices.length - 1 && choices.length > 1) {
        add(choice, "last one", "the last one");
      }
      const verbs =
        choice.action === "reschedule"
          ? ["move to", "move it to", "move me to", "reschedule to", "change to"]
          : ["book", "book me for", "book me in for"];
      for (const f of full) {
        for (const verb of verbs) add(choice, `${verb} ${f}`, `yes ${verb} ${f}`);
      }
      add(choice, `see you ${v.day} ${v.part}`);
      /* "Something sooner" is the Wednesday chip's own words. */
      if (choice.slotId === "wed-am") {
        add(choice, "something sooner", "sooner", "the sooner one", "sooner one");
      }
      return;
    }

    /* Confirm beat (book or move): bare affirmations, the exact
       action, and exact action+value forms for the offered slot.
       The cancel-confirm beat has no offered slot; its labels
       name the cancel. */
    if (choice.offeredSlotId && v) {
      const moving = beatIsMove;
      const { full, clocks } = valuePhrases(v);
      add(choice, ...AFFIRMATIONS);
      add(choice, ...full);
      add(choice, `see you ${v.day} ${v.part}`);
      for (const c of clocks) if (clockOwners.get(c) === 1) add(choice, c);
      if (moving) {
        add(choice, "move it", "yes move it", "yes please move it", "please move it");
        for (const f of full) {
          add(choice, `move to ${f}`, `move it to ${f}`, `move me to ${f}`, `yes move it to ${f}`);
        }
      } else {
        add(choice, "book it", "yes book it", "yes please book it", "please book it", "book that", "book");
        for (const f of full) {
          add(choice, `book ${f}`, `yes book ${f}`, `yes please book ${f}`, `book me for ${f}`, `book me in for ${f}`);
        }
      }
      return;
    }
    if (/\bcancel\b/.test(label)) {
      /* Sam cancel-confirm beat. */
      add(
        choice,
        ...AFFIRMATIONS,
        "cancel",
        "cancel it",
        "yes cancel it",
        "yes please cancel it",
        "please cancel it",
        "could you cancel it",
        "can you cancel it",
        "confirm cancellation",
        `cancel ${EXISTING.day}`,
        `cancel my ${EXISTING.day} appointment`,
        `cancel the ${EXISTING.day} appointment`,
        "cancel my appointment",
        "cancel the appointment",
        `yes please cancel my ${EXISTING.day} appointment`,
        `yes please cancel ${EXISTING.day}`,
      );
      return;
    }

    /* Intake / name / thanks beats: exact chip text (added
       above) plus a few exact short forms of the same words. */
    if (/missed my appointment/.test(label)) add(choice, "missed my appointment", "i missed an appointment");
    if (/need to rebook/.test(label)) add(choice, "rebook", "i need to rebook my appointment");
    if (/book a first visit/.test(label)) add(choice, "book a first visit", "first visit");
    if (/new patient/.test(label)) add(choice, "new patient", "im a new patient");
    if (/change my appointment/.test(label)) add(choice, "change my appointment");
    if (/need to reschedule/.test(label)) add(choice, "reschedule", "i need to reschedule my appointment");
    if (/thank you/.test(label)) add(choice, "thanks", "thank you so much", "great thanks");
  });

  return forms;
}

/* Two choices have the same effect when every field the caller
   acts on agrees; a form shared by same-effect choices (the two
   confirm chips) commits, a form shared across different
   effects clarifies. */
const effectKey = (c: Choice): string =>
  [c.slotId ?? "", c.offeredSlotId ?? "", c.action ?? "", c.caseRef ?? "", c.tag ?? ""].join("|");

/* Map a caller utterance onto the reply chips on offer, or
   clarify (null). Whole-utterance exact whitelist match only —
   see the module header. */
export function matchSpeechToChoice(spoken: string, choices: Choice[]): Choice | null {
  if (!choices.length) return null;
  const heard = stripEdgeFiller(normSpeech(spoken));
  if (!heard) return null;
  const matched = whitelistForms(choices).get(heard);
  if (!matched || !matched.length) return null;
  const effects = new Set(matched.map(effectKey));
  return effects.size === 1 ? matched[0] : null;
}

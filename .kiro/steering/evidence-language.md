---
inclusion: fileMatch
fileMatchPattern: ["src/core/**/*.ts", "src/components/evidence/**/*.tsx", "src/app/listing/**/*.tsx", "src/app/packet/**/*.tsx"]
---

# Evidence language rules

These rules apply to every string a patient sees about a single listing.

- Describe the record, not the person: "No listed number can be dialed", never "this doctor is fake".
- Banned on listing surfaces: ghost, phantom, fake, fraud, scam, dead, imposter, "switch to", "you should take", "sue". `pnpm check:wording` enforces this and runs on save via a hook.
- Every non-ok signal names its source and links to it.
- A phone that differs from the registry is `info`, never `caution` or `problem`. Registry phones are self-reported.
- Record age is `info` past 90 days and `caution` past 365 days, and the text says verification may not change the timestamp.
- Overall status has three values only: `clear`, `call_first`, `contradicted`. Adding a signal can never lower it.
- "Ghost network" is the name of the policy problem. It may appear on the landing page and in the pitch, never as a label on a listing.
- No em-dashes anywhere. Comments are one line.

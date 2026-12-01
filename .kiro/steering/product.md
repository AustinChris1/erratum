---
inclusion: always
---

# Erratum: product steering

An erratum is the note that a published line is wrong. Erratum is that note for one directory listing.

## The problem, in one line
A "ghost network" is an insurance directory full of listings a patient cannot use: wrong numbers, wrong specialty, retired or deactivated clinicians. In a JAMA Health Forum secret shopper study (Oct 2026, 5,822 calls, 5 states), 12.4% of calls produced an appointment and 55.6% of evaluable calls hit a directory error.

## Who it is for
A person with a Cigna plan looking for a psychiatrist or psychologist, holding the insurer's directory and a phone.

## The one path
1. Pick specialty and state, narrow by ZIP, city or name.
2. Open a listing: it is re-fetched live, then checked against NPPES, the OIG exclusion list and phone rules.
3. Save the evidence packet: directory row, retrieval time, SHA-256, registry result, checklist, state insurance department link.

## What we do not do
- No verdicts about a person. Signals describe the listing record, never the clinician.
- No crowd reports, no stored call logs, no accounts, no saved searches.
- No demand letters and no legal advice. The checklist says what 42 U.S.C. 300gg-115 covers (wrong network status) and what it does not (wait times at a correctly listed office).
- No phone calls placed by the app.

## Neighbors, and why we are different
- Ghost Network Watch grades plans by county from insurer files; it makes no claim about an individual listing.
- AINPI (FHIR IQ) audits the CMS National Provider Directory for directory professionals.
- Erratum is the patient path: one listing, its sources, and a packet.

## Dates to state precisely
CMS-4214-P (Federal Register, Oct 20, 2026): 90-day verification starts contract year 2028; public accuracy scores are a contract year 2029 requirement. The packet is for the person who needs care now.

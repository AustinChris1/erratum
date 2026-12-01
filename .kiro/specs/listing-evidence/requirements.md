# Requirements: listing evidence

## Introduction
A patient checks one insurer directory listing for a psychiatrist or psychologist and leaves with evidence they can hand to their plan or state regulator. Every statement is tied to a public source and a retrieval time. Nothing accuses a clinician.

## Requirement 1: find a listing
**User story:** As a patient, I want to find the listing I saw in my plan's directory, so that I check the same record.

1. WHEN the user selects a specialty and a state THE SYSTEM SHALL return listings from the latest dated snapshot whose location is in that state.
2. WHEN the user adds a ZIP prefix, city or name THE SYSTEM SHALL return only listings matching every filter given.
3. THE SYSTEM SHALL show the snapshot query and crawl time beside the results.
4. IF no snapshot exists for the specialty THEN THE SYSTEM SHALL say so and return no rows.

## Requirement 2: check a listing
**User story:** As a patient, I want to see what public records say about a listing, so that I know whether to rely on it.

1. WHEN the user opens a listing THE SYSTEM SHALL re-fetch it live from the insurer directory by its id and record the retrieval time and SHA-256 of the response.
2. IF the live fetch fails THEN THE SYSTEM SHALL use the snapshot row and label the result as snapshot data.
3. THE SYSTEM SHALL validate the NPI check digit (Luhn over prefix 80840).
4. WHEN the NPI is valid THE SYSTEM SHALL query NPPES and report whether an active record exists and which taxonomy it records.
5. THE SYSTEM SHALL classify every listed phone as dialable or not under NANP shape rules and give the reason for each failure.
6. WHEN a dialable number is listed for 10 or more clinicians in the state snapshot THE SYSTEM SHALL describe it as a shared scheduling line at info level.
7. WHEN the record's lastUpdated is older than 90 days THE SYSTEM SHALL report its age, at info level up to 365 days and caution beyond.
8. WHEN the NPI appears in the OIG LEIE list THE SYSTEM SHALL report it at problem level with a link to the official search.
9. THE SYSTEM SHALL report a phone that differs from the registry at info level only.

## Requirement 3: summarize without accusing
1. THE SYSTEM SHALL summarize signals as exactly one of clear, call_first, contradicted.
2. WHEN a signal is added to any set THE SYSTEM SHALL never produce a less severe summary than before.
3. THE SYSTEM SHALL never use the words ghost, phantom, fake, fraud, scam, dead, imposter, or advice such as "switch to" on listing-level text.
4. THE SYSTEM SHALL attach at least one source link to every signal that is not ok.

## Requirement 4: evidence packet
**User story:** As a patient, I want a packet I can print or attach to a complaint.

1. WHEN the user requests a packet THE SYSTEM SHALL include the directory row, the registry result, each source URL, retrieval time and SHA-256, the signals, and the generation time.
2. THE SYSTEM SHALL include a checklist that states what the No Surprises Act directory provision covers and what it does not cover.
3. THE SYSTEM SHALL link to the NAIC directory of state insurance departments.
4. THE SYSTEM SHALL NOT generate demand letters, store the packet, or store any user input.

## Requirement 5: agent access
1. THE SYSTEM SHALL expose search, check, packet, NPPES lookup and OIG check as MCP tools backed by the same functions the web app uses.

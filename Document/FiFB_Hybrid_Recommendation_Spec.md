# FiFB Hybrid Workout Recommendation Specification

**Active milestone** — Adapt one existing, reviewed workout program from a credible source into a complete, executable weekly plan. The source program is mandatory. Only automated library search and guideline retrieval (RAG) are deferred.

## Phase 1. Adapt a preselected program

The first demonstration uses a repeating two-day full-body week as a test case. Before enabling it, a reviewer must select a real program, verify authorship, professional credibility, intended population and reuse rights, then approve its FiFB exercise mappings and permitted changes. Pin the immutable program ID, version and source URL in the demo configuration. A public listing alone does not qualify a program.

### Adaptation contract

1. Load the pinned program directly. Check publication, scope, consent, profile and feasibility under the permitted changes. If the source is missing, withdrawn or incompatible, return no match before calling the model. Never generate from a profile and exercise catalogue alone.
2. Supply the original sessions and prescriptions, relevant user constraints and preferences, and eligible options for each editable slot. Preserve the source schedule, exercise order, mandatory slots, progression and prescriptions unless the approved version explicitly permits a particular change.
3. The LLM judges which permitted alternatives fit the user and the rest of the routine. It returns only the change list defined in section 4.2, bound to the pinned version. An empty list preserves the original. Reject complete plans, invented slots, unsupported edits and attempts to switch programs.
4. The server applies validated changes to a copy of the original, verifies the actual diff against the permissions, and validates the complete week under section 5. A repair may only revise the change list. If adaptation fails, offer the unchanged original only if it independently passes every check. Otherwise return no match.
5. Preview the source title, version, link, original and adapted values, reasons, complete schedule, prescriptions and estimated duration. Save the exact validated preview on acceptance. Verify both sessions reopen and can be performed in Flutter without missing parameters.

### Candidate sources pending review

See the [dated shortlist, ratings and normalization workflow](Workout_Routine_Sources.md) before selecting the pilot edition.

| Source | Prototype use | Limit |
|---|---|---|
| [openGym Coach](https://github.com/DuarteSantos8/openGym/blob/main/docs/AI_COACH.md) and [routine index](https://opengym.ch/routines/index.json) | Study proposal validation, user confirmation and machine-readable schedules | External IDs require explicit mapping |
| [Twice a week, still counts](https://opengym.ch/routines/twice-a-week/) and [plan JSON](https://opengym.ch/routines/plans/twice-a-week.opengym-plan.json) | Compare two complete sessions, including timed work and rest | FiFB V8 classifies Barbell Full Squat and Barbell Deadlift as difficulty 2. The current beginner cutoff is 1. Do not silently override it |
| [Lift Vault program search](https://liftvault.com/search/) and [Starting Strength overview](https://liftvault.com/programs/strength/starting-strength-spreadsheet/) | Examine program structure and progression | Preserve author attribution and distinguish rotations from fixed weeks |
| [MuscleWiki API](https://api.musclewiki.com/documentation) | Evaluate structured routine and workout access through /routines/{id}/full and /workouts/{id}/full | Confirm access, payload coverage and reuse terms before importing |

No routine has been imported and approved for this milestone yet. Source approval is the first implementation dependency.

### Acceptance tests

- Missing or unapproved source blocks the model call. An incompatible routine never triggers free generation.
- A full-week model response, wrong version or unauthorized substitution fails validation.
- An empty change list preserves the original. A single permitted substitution leaves every unrelated field unchanged.
- A failed adaptation cannot restore an excluded exercise through fallback.
- Preview, save and reopen preserve the source version, approved changes and exact workout parameters. Repeated acceptance creates one plan.

## Scope of the detailed specification

Sections 1–9 apply to adaptation in Phase 1. Wherever they describe retrieving or ranking multiple programs and guidelines, use the single pinned program and its approved rules instead. Automated retrieval and model selection among multiple programs belong to Phase 2.

## 1. Product decision

FiFB starts with a reviewed workout program, retrieves the evidence and exercise options relevant to that program, and uses an LLM to propose limited adaptations for one user. The server constructs and verifies the final plan. The user reviews the changes before saving.

The goal is a feasible, traceable program that respects the user's circumstances. FiFB makes no claim to identify a biologically optimal plan, guarantee safety or replace a qualified professional.

The target implementation has one plan generation path. Retire template-based greedy selection and hand-weighted exercise scoring from that path, including retries and fallback. Do not give the model legacy scores, generated plans as evidence, or instructions derived from those weights. No training or fine-tuning is required.

### Initial population

Start with healthy adults aged 18 or older who identify as beginners seeking general muscular fitness or muscle growth. Support only schedules, equipment and settings covered by reviewed program versions. Publish the supported combinations with each library release. A frequency accepted by the profile form does not guarantee program coverage.

Require explicit confirmation of scope. Missing eligibility information prompts clarification. Unresolved limitations, injury rehabilitation requests or medical restrictions stop generation and direct the user to qualified guidance. Never infer eligibility from an empty limitations field. Do not ask a model to diagnose or interpret medical free text.

## 2. Decision ownership

| Decision | Owner | Constraint |
|---|---|---|
| Which programs and substitutions are available | Content reviewers | Only published, versioned records |
| Which options fit this user | TypeScript retrieval service | Explicit eligibility rules in PostgreSQL and application code |
| Which feasible alternative best reflects preferences | LLM | Select only from supplied options and provide reasons |
| What the actual plan contains | Server plan builder | Apply permitted changes to the immutable reference version |
| Whether a proposal can be shown or saved | Independent validator | Recompute all enforceable constraints |
| Whether to adopt it | User | Explicit acceptance |

A preference can distinguish feasible options. It cannot override an exclusion, program requirement or scope restriction. When equally suitable options remain, preserve the original choice or use a stable ordering. Document tie-breaking as a product decision.

## 3. Knowledge base

Keep three collections with shared source records. Use relational keys for identity and retrieval. Versioned JSONB is suitable for nested session definitions if the publishing process checks all nested references.

### 3.1 Sources and publication

Each source records its ID, title, author or organization, URL or DOI, publication or revision date when available, retrieval date, precise section or table, population, evidence type, usage rights and review history. Record unknowns explicitly. Block publication when the intended use lacks clearance.

Keep the source material, normalized representation and personalized output distinguishable. For each prescribed parameter record whether it came directly from the program, was derived from a cited guideline, or was added as a FiFB policy. A missing value remains unknown until a reviewed mapping resolves it.

Use the lifecycle `draft → reviewed → published → withdrawn`. Publishing freezes the version. Corrections create a new version. Record reviewer identity, qualification, review scope and date. Administrative approval covers data quality only. Require documented exercise-professional review of program mappings, adjustment ranges and substitution rules before public release. This is a proposed FiFB release policy.

### 3.2 Reference programs

Each program version must include

- Stable program ID, version, title, source references, applicable goals, experience, setting and frequency.
- Ordered sessions, schedule constraints, recovery requirements where specified and the supported planning horizon.
- Stable slot IDs, original exercise IDs, purpose, order, mandatory status, sets, reps or timed duration, rest and any required effort or loading instructions.
- Explicit adaptation permissions per slot, permitted alternative IDs and prescriptions, dependencies between changes and applicable evidence or policy IDs.
- Duration assumptions, progression instructions where supplied and publication status.

Default to preserving every element. A missing permission forbids that change. A required loading instruction, multi-week phase or progression rule that cannot survive preview, storage and workout execution makes the program ineligible until the application supports it. Never silently flatten a phased program into a repeating week.

### 3.3 Exercise catalogue

Use stable FiFB exercise IDs. Record source and external ID, version, active and review status, required equipment, primary and secondary muscles, movement pattern, exercise type, experience suitability and timing assumptions. Distinguish verified bodyweight exercises from unknown equipment.

A replacement is a directed relationship for a specific slot. Record the permitted replacement, its purpose, equipment, applicable population, replacement prescription and rationale. Shared muscles or a shared movement pattern alone cannot authorize a substitution. Never assume equivalent loads or transfer reps to timed exercises automatically.

### 3.4 Training guidelines

Each guideline includes an ID and version, source locator, population, training outcome, summary, applicability conditions and intended use. Separate research findings, professional guidance, FiFB policies and user preferences.

Classify each rule as an enforceable constraint or advisory context. An enforceable rule must define its units, scope, calculation, missing-data behavior and tests. A population-level finding does not automatically establish an individual minimum, maximum or safety threshold. Conflicting mandatory rules block publication or generation until resolved.

### 3.5 Initial source review queue

| Candidate | Intended use | Review required |
|---|---|---|
| [ACSM position stand on resistance training in healthy adults](https://pubmed.ncbi.nlm.nih.gov/41843416/) | Evidence on training variables and outcomes | Check population, outcome and full context before encoding a rule |
| [ACE resistance training workouts for beginners](https://www.acefitness.org/resources/everyone/blog/8650/resistance-training-workouts-for-beginners/) | Candidate practical program material | Verify completeness, adaptation rights and slot mappings |
| [ACE exercise library](https://www.acefitness.org/resources/everyone/exercise-library/) | Cross-check exercise metadata | Review individual entries and reuse terms |
| [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) | Catalogue identifiers and seed data | Verify the pinned snapshot, metadata and separate media rights |

These links are a review queue. Inclusion grants no publication approval. A catalogue entry cannot establish the effectiveness of a program. A general guideline cannot establish that its authors endorsed a FiFB adaptation.

## 4. Generation workflow

```mermaid
flowchart TD
    A[Profile, preferences and history] --> B{Within supported scope?}
    B -->|No| C[Explain missing input or unsupported scope]
    B -->|Yes| D[Retrieve published programs and applicable guidelines]
    D --> E[Build eligible options for each slot]
    E --> F{Any feasible program?}
    F -->|No| G[Return no matching program]
    F -->|Yes| H[LLM selects a program and proposes changes]
    H --> I[Server applies changes and validates entire plan]
    I -->|Valid| J[Save pending proposal and show preview]
    I -->|Invalid| K[Repair once or evaluate unchanged reference]
    K --> L{Passes the same validator?}
    L -->|No| G
    L -->|Yes| J
    J --> M{User decision}
    M -->|Dismiss| N[Close proposal]
    M -->|Accept| O[Revalidate saved snapshot and persist atomically]
```

### 4.1 Snapshot and retrieval

1. Read the authenticated profile, eligibility confirmation, goal, experience, location, available equipment, frequency, time budget, priority muscles, preferences and exclusions. Distinguish omitted information from an explicitly empty list.
2. Summarize completed workouts and explicit feedback over a documented window. Mark missing history as unknown. Recent repetition alone never penalizes an exercise. A skipped set alone does not establish dislike or excessive difficulty.
3. Filter published programs by population, goal, experience, frequency, setting and representability. Retrieve applicable guidelines by population, goal and program tags. SQL filtering is sufficient for the initial version.
4. For every slot, consider the original exercise and explicitly approved alternatives. Remove inactive, unreviewed, excluded, under-specified or incompatible options. A missing mandatory slot eliminates that program. Check combinations for schedule and time feasibility.
5. Prefer direct matches, then programs requiring fewer mandatory edits. Break remaining ties using stable IDs. Limit the context to a documented number of feasible versions. Never expand eligibility to fill the candidate list.

Read a consistent snapshot in a short transaction. Release database locks before calling an external provider. Recheck relevant versions before saving a pending proposal. Discard stale results.

### 4.2 Model contract

Send only the allowed profile fields, history summary, eligible program versions, permitted option IDs per slot, applicable guidelines and their IDs. Obtain explicit consent before sending personal context to an external provider. Exclude names, email, account IDs, tokens, raw notes and medical text. Without consent, skip the external call and evaluate an unchanged eligible reference.

The model returns a strict Zod-validated change list. It can choose one supplied program and select a predefined option for each changed slot. Scheduling and prescription changes require server-defined options too. No arbitrary SQL, URLs, exercises, numbers or full replacement plans are accepted.

Illustrative response using fictional IDs

```json
{
  "programId": "home-a",
  "programVersion": 3,
  "changes": [
    {
      "slotId": "day1-push",
      "optionId": "bench-press-approved",
      "reasonCode": "USER_EXCLUSION",
      "evidenceIds": ["mapping-42"]
    }
  ]
}
```

Reject unknown keys, duplicate slot changes, cross-program options, unsupported reason codes and ungrounded evidence IDs. An empty change list is valid when the original fits. The server resolves each option to an exact exercise and prescription, derives the before/after diff and renders explanations from verified facts. A preference-based reason must refer to an actual preference. Do not describe a user preference as a scientific finding.

### 4.3 Worked example

A beginner requests three home sessions of up to 45 minutes, has dumbbells and a bench, and excludes push-ups. A candidate program includes a horizontal push slot. Its published mapping explicitly permits a dumbbell bench press with a reviewed prescription.

The server removes push-ups from selectable options. The model can select the approved replacement. The server checks the complete week and recalculates session time. The preview explains that the original exercise was excluded and identifies the program mapping that permits the replacement. It makes no claim that one exercise is universally superior.

Without the bench, the approved mapping, or a feasible time budget, the server must find another authorized option or program. If none exists, return no match. Never invent a substitute.

## 5. Independent validation and recovery

Run the same validator on model proposals, repaired responses, unchanged references and saved proposals at acceptance.

| Check | Required behavior |
|---|---|
| Identity | Verify every program, slot, exercise, option and evidence reference against the supplied set and current publication state |
| Prescription | Require positive sets, valid rest and exactly one applicable target, reps or duration in seconds. Enforce authorized option values |
| Profile | Recheck scope, exclusions, experience, location, equipment and explicit availability |
| Schedule | Verify distinct weekdays, session count, order and applicable recovery constraints |
| Integrity | Preserve mandatory slots, dependencies, permitted order, progression and program-specific limits |
| Weekly workload | Recompute applicable volume and frequency using the published counting method, including how secondary muscles are treated |
| Duration | Recalculate each session using the actual prescription and documented assumptions |
| Explanation | Derive changes from the constructed plan and check every reason against profile facts and applicable mappings |

Estimate session seconds as the sum of active work, prescribed rest intervals, transitions and explicitly included warm-up or cooldown allowances. For rep-based work use sets × reps × documented seconds per rep. For timed work use sets × target seconds. Count rests where prescribed. Compare unrounded seconds against the budget and round only for display. Reject unsupported timing structures or missing required assumptions. Label estimates as approximate.

On invalid output allow at most one repair with structured errors and the same candidate set. On timeout, refusal or failed repair, validate an unchanged retrieved program. An unchanged program containing an excluded exercise must fail. If no valid result remains, return a specific failure reason. Never invoke unconstrained generation or the retired scoring engine.

## 6. API, preview and persistence

Preserve the existing authenticated recommendation routes, response envelopes and ownership checks. Verify Flutter `/api/v1` routes and preserve the prefix and role checks in the Express routers. Recommendation and adaptive session routes remain v1 only. Route names below are relative to the existing API prefix.

| Operation | Behavior |
|---|---|
| `POST /recommendations` | Generate a preview without creating a workout plan |
| `POST /recommendations/:id/accept` | Validate the saved proposal and create exactly one private workout plan |
| `POST /recommendations/:id/dismiss` | Close a pending proposal without changing any workout plan |

Preserve `runId`, `plan`, `plan.schedule`, `plan.items` and `selections` with existing field names. Add reference title and version, source links, session estimates, changes, reasons, assumptions and generation mode. Show sets, reps or timed duration and rest. Flutter should display the server session total to avoid summing rounded exercise times.

For unsuccessful generation preserve `problem` and add a stable code such as `PROFILE_INCOMPLETE`, `OUT_OF_SCOPE`, `NO_MATCH` or `GENERATION_UNAVAILABLE`. Do not expose an actionable plan or allow acceptance of failed runs.

Store the minimum replayable input snapshot, eligible option references, knowledge and policy versions, model and prompt versions when used, validated output, change list, validation outcome, fallback reason, user decision and saved plan ID. Restrict snapshot access and define retention before release.

At acceptance, lock the user-owned plan run. Return the existing plan ID on a repeated successful request. Reject dismissed or stale proposals. Recheck relevant input versions and validate the saved plan against current data. If invalid, request a new preview. Never call the LLM or silently edit the proposal at acceptance. Insert the exact previewed plan and mark the run accepted in one transaction. Concurrent accept and dismiss requests must resolve to one consistent decision.

## 7. Replacement and rollout

1. Publish a reviewed pilot library and a coverage matrix. Add schema changes through new Flyway migrations. Preserve applied migrations and existing user plans.
2. Build retrieval, plan construction and validation first. Verify an unchanged reference can pass end to end without a model.
3. Add bounded model adaptation, source display and failure handling. Test against fixed provider responses and real provider samples with synthetic profiles.
4. Switch plan generation and acceptance together. Require a fresh preview for pending legacy plan runs. Preserve previously accepted plans and repeat-accept behavior.
5. Remove obsolete scoring, template generation and related admin dependencies after checking shared callers. Do not delete shared catalogue, feedback or session functionality. Review live substitution and progression separately before claiming professional grounding for either feature.

If a release must be disabled, serve only validated unchanged references or report unavailability. No legacy engine is required in production. Historical comparisons may use a frozen offline revision.

## 8. Verification and release gates

| Scenario | Expected result |
|---|---|
| Eligible original already fits | Zero edits accepted with source attribution |
| Excluded exercise has one approved replacement | Exact authorized substitution and matching explanation |
| Required slot lacks options | Candidate rejected before model invocation |
| Model invents a citation or changes a mandatory slot | Reject, repair at most once, then validate fallback |
| Individually valid edits exceed the total time budget | Reject the combined plan |
| Scope is unclear or profile incomplete | No external call and no actionable plan |
| External processing declined | No data sent externally |
| Source withdrawn or relevant profile changed after preview | Acceptance blocked and refresh requested |
| Two simultaneous accepts | One plan ID and one stored plan |
| Dismiss followed by accept | No plan created |
| Provider unavailable | Valid unchanged reference or explicit failure |

Release requires all deterministic contract and integrity tests to pass, no known hard-constraint violations in displayed test proposals, traceable published sources for every program and change, and documented independent review of representative outputs. Exercise the server TypeScript typecheck and relevant Jest suites, Flutter analysis and tests, and Flyway migrate and validate in an isolated database for schema changes.

Compare unchanged retrieval, deterministic adaptation and LLM adaptation on the same profile matrix. Include sparse equipment, missing history, exclusions, unsupported profiles and repeated runs. Report raw and post-validation violation rates separately, coverage, false refusals, program fidelity, preference satisfaction, source accuracy, repair rate, latency and cost. Use an independent professional rubric for exercise quality. Set evaluation thresholds before running the comparison.

User acceptance and adherence are separate outcomes. Passing software validation does not demonstrate long-term effectiveness or clinical safety.

## 9. Decisions required before public release

- Which specific program versions have documented usage rights and qualified review?
- Which goals, equipment combinations and schedules have adequate verified coverage?
- Which timing assumptions, workload calculations and adaptation options are approved for each version?
- Which model, consent flow, retention period and operating limits meet the evaluation criteria?

Until these decisions are recorded, use synthetic fixtures for development and label demonstrations accordingly.

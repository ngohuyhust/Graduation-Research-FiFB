# FiFB Guideline-Based Workout Recommendation Specification

**Status** — Agreed direction, updated 2026-12-29. Not implemented yet.

FiFB builds each weekly plan from a program whose training parameters come from cited guidelines. The server chooses exercises with explicit rules. No scoring weights and no LLM are needed to produce a plan.

## 1. Decisions

| Topic | Decision |
|---|---|
| Source of programs | FiFB writes a small set of versioned programs. Every training parameter cites a credible source (section 2) or is labelled a FiFB policy |
| Expert review | Not required. FiFB never claims that a professional reviewed or endorsed a program |
| Exercise choice | Hard constraints first, then a fixed order of preference. No points |
| LLM | Optional helper for free-text preferences and explanations. It never decides sets, reps, rest or load |
| Retrieval of guidelines at run time (RAG) | Deferred. Guidelines are read once during development and stored as rules |
| Published routines (openGym, Boostcamp) | Test data or comparison only. Ratings and user counts are not evidence |

FiFB claims that a plan follows its cited rules and the user's constraints. It does not claim that the plan is optimal, medically safe, or proven to improve results for an individual.

## 2. Credible sources

A source may define a training parameter only if it is one of these:

1. A guideline or position stand from a recognized professional or public health body.
2. A peer-reviewed review or meta-analysis.

Record the title, authors, year, DOI or PubMed ID, population, and the exact place where the value appears. When sources disagree, prefer the newer guideline, then the older guideline, then the review, and record the conflict. A developer checks each stored value against the source text. This is a data check, not a professional review.

| ID | Source | Type |
|---|---|---|
| ACSM-2026 | [Currier et al. 2026, ACSM Position Stand](https://pubmed.ncbi.nlm.nih.gov/41843416/). 137 systematic reviews, more than 30,000 participants, healthy adults aged 18 or older | Guideline |
| ACSM-2009 | [ACSM Position Stand 2009, Progression models](https://pubmed.ncbi.nlm.nih.gov/19204579/). Updated by ACSM-2026 | Guideline |
| IVERSEN-2021 | [Iversen et al. 2021, No Time to Lift?](https://pubmed.ncbi.nlm.nih.gov/34125411/) | Narrative review |

The values below were checked against the PubMed abstracts on 2026-12-29. Add page or section locators from the full texts before publishing the first program.

[Free Exercise DB](https://github.com/yuhonas/free-exercise-db/tree/f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5) supplies exercise names, instructions and equipment. It is not evidence for training parameters.

## 3. Rule table

"Enforced" rules can reject a plan. "Program value" rules set the prescription. "Advisory" rules only add information to the preview. The last column shows what FiFB decided beyond the source.

| Rule | Source statement | FiFB value | Use | FiFB's own choice |
|---|---|---|---|---|
| R1 Frequency | Novices train 2–3 days a week (ACSM-2009). At least 2 sessions a week enhanced strength (ACSM-2026) | 2 or 3 days | Enforced | None |
| R2 Rep range | Novice loads of 8–12 RM (ACSM-2009) | Perform 8–12 reps | Program value | Using reps as a target instead of measuring RM |
| R3 Sets per exercise | 2–3 sets enhanced strength (ACSM-2026) | 3, or 2 when time is short | Program value | When to use 2 or 3 |
| R4 Weekly minimum | At least 4 weekly sets per muscle group for time-efficient training (IVERSEN-2021) | 4 sets for each group in section 4.2 | Enforced | The groups, the counting method and rejecting plans below 4 |
| R5 Weekly volume for growth | 10 or more weekly sets enhanced hypertrophy (ACSM-2026) | Show the current total and this reference for `build_muscle` | Advisory | None |
| R6 Movements | At least one leg press movement, one upper-body pull and one upper-body push (IVERSEN-2021) | Required in every session | Enforced | Requiring them in every session |
| R7 Order | Large muscle groups and multi-joint exercises first (ACSM-2009) | Fixed slot order, core last | Program value | The exact slot order |
| R8 Rest | 1–2 minutes between sets in the 6–12 RM zone (ACSM-2009) | 90 seconds | Program value | 90 seconds within the range |
| R9 Load increase | Increase by 2–10% when the user can exceed the target by 1–2 reps (ACSM-2009) | 2.5% by default, never above 10% | Enforced | 2.5% and the trigger in section 6.2 |
| R10 Equipment | Machines or free weights may be chosen by goal, availability and preference (IVERSEN-2021). Equipment type did not consistently affect outcomes (ACSM-2026) | Choose by equipment and preference within a slot | Basis for section 5 | Which exercises share a slot |
| R11 Failure | Training to momentary fatigue did not consistently affect outcomes (ACSM-2026) | Do not ask users to train to failure | Program value | None |

**RM and reps differ.** An 8–12 RM load is one the user could lift at most 8–12 times. FiFB uses 8–12 reps as a target and does not measure or estimate RM. A user can complete 10 reps with a load that is too light, so the app asks for a challenging weight and relies on progression to adjust it.

**R4 is a FiFB program rule.** It comes from a narrative review about training with limited time. It is not a biological threshold that applies to everyone.

R10 supports choosing between exercises in the same role. It does not prove that any two exercises are interchangeable.

### FiFB policies

These are product decisions without a scientific source. Label them that way in code, the interface and the report.

- Everything in the last column of the rule table.
- The order of preference and the order of set and core reductions in section 5.
- How exercises are assigned to roles and muscle groups.
- Timing assumptions: 4 seconds per rep, 60 seconds to change exercise and 5 minutes to warm up. Four seconds is the slow end of the 1–2 seconds up and 1–2 seconds down in ACSM-2009.
- A timed core set lasts 30 seconds.
- A user who enters more than 3 days is offered the 3-day program.

Store the rules in one TypeScript file, with the source ID and value next to each other. Changing a value requires a new rule version.

## 4. Programs

### 4.1 Supported users

The first release supports adults aged 18 or older who are beginners and confirm that they have no injury or medical restriction affecting exercise.

| Profile | Result |
|---|---|
| `general_fitness`, `build_muscle`, `strength` | Supported by the same beginner programs |
| `lose_fat` | Same programs, with a notice that FiFB provides strength training and does not predict fat loss |
| 2 or 3 days | Matching program |
| 4–7 days | 3-day program as an alternative. The preview says it differs from the requested days, and the button reads "Save 3-day plan" |
| 1 day | `UNSUPPORTED_FREQUENCY` |
| Intermediate or advanced | `OUT_OF_SCOPE` until a program for that level is published |
| Scope not confirmed | `PROFILE_INCOMPLETE` |

All goals use the same beginner programs in this release. The goal changes the explanation and the R5 information, not the prescription. Plans differ by days, time, equipment, preferences, priority muscles and logged results. State this openly in the app and the report. Separate programs per goal can follow later.

Never interpret the free-text `limitations` field or treat an empty field as confirmation. Display it back to the user with the preview.

### 4.2 Program structure

A program has a stable ID, version, title, supported days, rule version and ordered sessions. Each session contains ordered slots. A slot has a role, allowed movement patterns in order, sets, rep range or seconds, rest, and whether it is required.

| Slot | Session A | Session B |
|---|---|---|
| 1 Legs | squat | single_leg, then squat |
| 2 Push | horizontal_push | 2 days: horizontal_push. 3 days: vertical_push, then horizontal_push |
| 3 Pull | vertical_pull, then horizontal_pull | horizontal_pull, then vertical_pull |
| 4 Hinge | hinge | hinge |
| 5 Core, optional | core | core |

- `full-body-2` runs A and B on Monday and Thursday.
- `full-body-3` runs A, B and A on Monday, Wednesday and Friday.

Allowing either pull pattern matters. The current templates require a vertical pull, which most home users cannot do.

R4 counts sets for four groups: legs, chest, back, and glutes with hamstrings. Count each set once, for the group of its slot. A vertical push counts for shoulders, not chest. This is FiFB's estimate of volume, since a squat or row also trains other muscles. The catalogue has no secondary muscles, so arms and shoulders are not checked. The preview must not present these totals as complete muscle volume.

### 4.3 Coverage

Simulated on 2026-12-29 against the 64 exercises in [V8](../server/flyway/sql/V8__core_exercise_catalog.sql) for beginners with 60 minutes. This checks equipment and time, not training effect.

| Equipment | Current templates | New programs |
|---|---|---|
| Full gym | Yes | Yes |
| Dumbbells | No | Yes |
| Dumbbells and bench | No | Yes |
| Dumbbells, bench and bands | No | Yes |
| Dumbbells, bench and pull-up bar | No | Yes |
| Bands and pull-up bar | No | Yes |
| Barbell, rack and bench | No | Yes |
| Bands only | No | No, no pull exercise |
| No equipment | No | No, no pull exercise |

Add `Suspended_Row` (suspension straps) and `Inverted_Row` (barbell and rack) from the same pinned Free Exercise DB snapshot. Both are listed there as beginner exercises. Users with no equipment or only bands receive `NO_MATCH` with a suggestion to add a pull-up bar with bands, straps or dumbbells.

## 5. Generation

```mermaid
flowchart TD
    A[Profile] --> B{In scope?}
    B -->|No| X[Return a problem code and what to change]
    B -->|Yes| C[Load the published program]
    C --> D[Remove exercises that break a hard constraint]
    D --> E{Every required slot has an option?}
    E -->|No| X
    E -->|Yes| F[Take the next set and core configuration]
    F --> G{Any combination fits the time?}
    G -->|No, more configurations| F
    G -->|No, none left| X
    G -->|Yes| H[Choose the fitting combination by order of preference]
    H --> I[Validate the whole week]
    I -->|Invalid| X
    I -->|Valid| J[Save and preview]
```

### 5.1 Hard constraints

Keep exercises that are active, approved, within the user's difficulty level and equipment, and not disliked or excluded. Unknown equipment is not bodyweight. Do not repeat an exercise in one session.

### 5.2 Session time

Seconds = warm-up + sum of (sets × work + (sets − 1) × rest) + (exercises − 1) × change time.

Work is 12 reps × 4 seconds, or the timed target. Double it for exercises done one side at a time.

Try these configurations in order. Use the same one for the whole week.

| Order | Configuration | Session time for beginner exercises in V8 |
|---|---|---|
| 1 | 3 sets with core | 35–43 minutes |
| 2 | 3 sets without core | 30–37 minutes |
| 3 | 2 sets with core | 24–29 minutes |
| 4 | 2 sets without core | 20–25 minutes |

This order protects the sets of the required slots before the optional core slot. It is a FiFB policy. Every configuration reaches the R4 minimum.

### 5.3 Search

For each configuration, search combinations of exercises that fit the session time. Choose only among combinations that fit, comparing them in this order and stopping at the first difference:

1. More exercises the user marked as liked.
2. More exercises that target a priority muscle.
3. More exercises kept from the same slot of the user's latest accepted plan, so the routine stays stable.
4. Earlier movement patterns in the slot order.
5. The fixed default order stored in the program version. Never use random UUID order.

Return `TIME_BUDGET` with the shortest possible time only when no configuration has a fitting combination. Choosing a preferred exercise first and checking time afterwards is not allowed, because it can reject a user who has a valid plan. For example, with 2 sets and no core, a session with a liked one-arm row takes 22 minutes, while the same session with a two-arm row takes about 20.5.

A depth-first search that stops when the minimum remaining time exceeds the budget is enough. Each session has at most five slots. No solver or separate service is needed.

### 5.4 Validation

Recompute R1, R4 and R6, equipment, exclusions, duplicates and session time from the finished plan. Validation does not reuse results from the search.

A recent workout or a single "hard" rating never changes the plan by itself. "Hard" affects progression and lets the user request a swap.

## 6. During a workout

### 6.1 Replacing an exercise

Use the hard constraints and order of preference from section 5, limited to the slot. The change applies to the current session only, so it does not alter the weekly totals of the saved plan.

- Never offer the current exercise or another exercise already in the session.
- Prefer the same movement pattern. Offer another pattern allowed by the slot only when none fits, and tell the user that the movement changes.
- Check the time left using the formula in section 5.2 and the sets not yet logged in each slot.
- Keep the slot's sets, rep range and rest. Clear the target weight, because loads do not transfer between exercises.
- Switch between reps and a timed target only in the core slot.
- For `too_hard`, offer exercises with a lower difficulty. Beginners already receive only the lowest level, so when none exists, offer other exercises in the slot, suggest a lighter load, and do not claim that they are easier.
- In a plan the user created, use the exercise's own movement pattern and keep the user's prescription.

This replaces the scoring still used by [adaptive-session.service.ts](../server/src/modules/recommendations/adaptive-session.service.ts).

### 6.2 Next target

Check the last completed workout against these conditions in order. Apply the first match only.

| Order | Condition | Suggestion |
|---|---|---|
| 1 | Fewer sets than prescribed, or different loads across sets | Keep the target. Never increase |
| 2 | Rated hard, or any set below 8 reps | Keep or slightly reduce the load |
| 3 | Bodyweight exercise with no added load | Add reps up to 15, then keep the target |
| 4 | Every set reached 12 reps, in two workouts in a row at the same load or in one rated easy | Increase the load by 2.5% and return to 8 reps |
| 5 | Anything else | Keep the load and add reps |

The 2–10% limit comes from R9. The 12-rep trigger, two workouts, the easy rating and the return to 8 reps are FiFB policies. If the next available weight is more than 10% heavier, keep the load and continue adding reps. The user confirms every change.

Apply this table only to items with a rep range. For an item with a single rep target, which includes plans made before this release, suggest a load increase only when every prescribed set exceeds the target by at least 2 reps and the workout is not rated hard. Keep the user's rep target.

### 6.3 Defects to fix with this work

From the [independent review](FiFB_Independent_Review_2026-12-28.md):

- **#10** A retired exercise in a saved plan can be started but not logged or replaced.
- **#11** A load increase can be accepted after its exercise is retired.
- **#15** Two slots with the same exercise share logged sets.
- **#31** Time already used is subtracted more than once for repeated exercises.

## 7. Data and API

### Database

Add a new Flyway migration. Leave V1–V8 and saved user plans unchanged.

- `program_versions`: program ID and version as the key, title, days, rule version, content as JSONB, status (`draft`, `published`, `withdrawn`) and timestamps. A published version cannot be edited.
- `workout_plan_items.reps_max` and `workout_plan_items.slot_role`, both nullable. When `reps_max` is set, `reps` is the low end of the range. Existing rows keep their meaning.
- `session_exercise_logs.planned_item_id`, nullable. It holds the slot ID from the session snapshot, which stays the same after a replacement. Older logs without it are matched by exercise.
- `recommendation_exercises.is_unilateral`, used for session time. Bodyweight is derived from the equipment.
- A scope confirmation field on the training profile.
- The two exercises in section 4.3 and a `suspension straps` equipment record.

Store the program ID and version in `recommendation_runs.input`. `saved_plan_id` already links the run to the plan, so the plan needs no extra column.

Session snapshots copy every column of a plan item, so new columns are kept when a workout starts or resumes. The other places must be changed explicitly:

| Place | Change |
|---|---|
| Plan create and update API | Accept and return `repsMax` and `slotRole` |
| Flutter plan editor | Keep both fields when saving. The editor sends all items again and the server replaces them, so a missing field would be lost |
| Flutter live workout | Show the rep range, send `plannedItemId`, and group logged sets by slot |
| Set creation API | Check that `plannedItemId` belongs to the session and matches the exercise |
| Progression | Read the rep range from the slot |

Reuse `recommendation_runs`, `recommendation_feedback` and `user_exercise_preferences`. Stop using `estimated_minutes`. Remove `recommendation_templates` only after the admin screens use `program_versions`.

Before publishing, check the 64 seeded classifications and mark the unilateral exercises. The classifications are marked approved without a reviewer, and some need correction. For example, Cable Deadlifts targets quadriceps.

### API

Keep the current routes, ownership checks and response envelope. Update [api.md](Design/features/recommendations/api.md) with the implementation.

| Route | Behavior |
|---|---|
| `POST /recommendations` | Return a preview without creating a plan |
| `POST /recommendations/:id/accept` | Lock the run, generate again and compare. Save only if the plan is identical. Repeated requests return the same `planId` |
| `POST /recommendations/:id/dismiss` | Close the preview |

The Flutter profile form accepts 15 minutes or more. Show there that a FiFB plan currently needs at least about 21 minutes, so users do not learn this only from an error.

Generation is deterministic, so the existing recompute-and-compare check still works. Add to the preview: program title and version, rep range, sets, rest, session minutes, a reason for each exercise, the rules used with source links, and notices. When there is no plan, keep `problem` and add `code`: `PROFILE_INCOMPLETE`, `OUT_OF_SCOPE`, `UNSUPPORTED_FREQUENCY`, `NO_MATCH` or `TIME_BUDGET`.

### Wording in the app

- Use "Built from published training guidelines" with a link to the sources.
- Do not use "expert approved", "scientifically optimal" or "safe for you".
- Separate guideline reasons from personal ones. For example: "3 sets: ACSM 2026" and "Dumbbell Bench Press: you have no barbell".

## 8. Optional LLM features

Build these only after sections 4–7 work without an LLM.

- **Preferences.** Convert a sentence such as "I prefer machines" into structured preferences. Validate the result with Zod and let the user confirm it before it is saved.
- **Explanations.** Reword facts the server already produced. The model may cite only the source IDs it receives.

Ask for consent before sending profile data to a provider. Exclude names, email, account IDs, limitations and notes. If the model fails or the user declines, the app shows the standard text and the same plan.

## 9. Delivery

| Step | Work | Done when |
|---|---|---|
| 1 | Rule file, classification check, migration | Every value has a source or policy label. Flyway migrate and validate pass on an isolated database |
| 2 | Generator and validator | Unit tests cover section 10 |
| 3 | API and Flutter preview | A plan can be previewed, saved, reopened and performed with its rep range |
| 4 | Replacement, progression and the four defects | No scoring remains in the recommendation module |
| 5 | Evaluation | Results reported against thresholds set in advance |
| 6 | LLM features, if time allows | Turning them off does not change any plan |

Replace generation and acceptance in one release. Pending previews from the old rule version must be refreshed. Keep the old scoring in a Git tag for comparison only.

## 10. Tests and evaluation

### Acceptance tests

- Each row in section 4.3 gives the listed result.
- The same input always gives the same plan, regardless of database order.
- A liked exercise is chosen when allowed. An excluded exercise never appears, including after a replacement.
- Each configuration in section 5.2 is used at a suitable budget and meets R4.
- With dumbbells, a bench, 21 minutes and a liked one-arm row, the user still receives a plan. `TIME_BUDGET` appears only when an exhaustive check finds no fitting combination.
- The validator rejects a plan with a missing pull, too few weekly sets or unavailable equipment.
- Replacing an exercise keeps sets, rep range, rest and slot. Logged sets stay with their slot.
- Editing a saved plan in Flutter keeps its rep ranges and slot roles.
- Each row in section 6.2 is tested, including 12 reps in every set with a hard rating, which never increases the load.
- Changing data unrelated to the plan, such as a workout note, does not change the result.
- Every reason shown matches the profile and the rule that caused it.
- Two simultaneous accepts create one plan. A dismissed or outdated preview cannot be accepted.
- Every value shown as guideline-based links to a source in section 2.

### Comparison

Use 30–40 fixed profiles covering equipment, time, exclusions, preferences and unsupported cases. Write the expected outcome for each profile before running the comparison. Compare three versions: the old scoring, the new rules with a preferred-first choice, and the new rules with the search in section 5.3. Add LLM preferences if step 6 is built.

| Measure | Question |
|---|---|
| Constraint violations | Does any plan break a hard constraint? |
| Rule compliance | How many plans meet R1, R4 and R6? |
| Coverage | How many supported profiles receive a plan? |
| False rejections | How many users are refused although a valid plan exists? |
| Preference satisfaction | How often is a feasible liked exercise or priority muscle used? |
| Usability | Can 10–15 test users understand the reason for their plan? |

A simulation on 2026-12-29 covered 7 equipment sets, 2 or 3 days, 15–60 minutes and at most one liked exercise. Preferred-first choice wrongly refused 370 of 14,640 feasible cases (2.5%), all at 21–23 minutes. The search refuses none by design. Report it as a correctness fix with a small effect, and include short sessions in the fixed profiles.

These measures show software quality and agreement with the cited rules. They do not show muscle or strength gains. Without professional review, state this limit in the report.

## 11. Related documents

- [Workout_Routine_Sources.md](Workout_Routine_Sources.md) is background research. Its import workflow and pilot program choice no longer apply.
- [FiFB_Final_Development_Plan.md](FiFB_Final_Development_Plan.md) sections 3.3, 6 and 13.2 and the [GR2 report](<Report GR2/GR2_Research_Direction_Report.md>) sections 2.3 and 3.2.3 still describe scoring weights or expert feedback. Update them to match this specification.
- [Current recommendation design](Design/features/recommendations/spec.md) describes the implemented version until the new one is released.

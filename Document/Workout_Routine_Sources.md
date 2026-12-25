# FiFB routine selection and normalization

Research snapshot • 2026-12-20 • Candidate review only

## Shortlist

Start with three distinct use cases. Keep one optional two-day program if that schedule is required. Each link identifies the edition measured. The figures are Boostcamp's displayed rating, rating count and athlete count. They do not measure completions, clinical outcomes or unique active users across platforms.

| Priority | Program and source | Days/week | Rating / 5 | Ratings | Athletes | Why consider it |
|---|---|---:|---:|---:|---:|---|
| Gym | [GZCLP — Cody Lefever](https://www.boostcamp.app/programs/gzcl-program-gzclp) | 3–4 | 4.4 | 883 | 40,757 | Highest rating and largest audience in the compared set. Preserve tier-specific loading and progression. |
| Home | [r/bodyweightfitness Recommended Routine](https://www.boostcamp.app/programs/r-bodyweight-recommended-routine) | 3 | 4.2 | 93 | 15,318 | Bodyweight progressions. Verify supports for pulling movements and preserve paired work. |
| Limited equipment | [Dumbbell PPL](https://www.boostcamp.app/programs/dumbbell-p-p-l) | 3 | 4.1 | 153 | 12,370 | Distinct split. Check pull-ups and hanging work before claiming dumbbell-only compatibility. |
| Optional short week | [Bodybuilding Minimum Effective Dose](https://www.boostcamp.app/programs/minimum-effective-dose-hypertrophy-program) | 2 | 4.1 | 41 | 3,048 | Two gym days, 45 minutes listed. Smaller review sample. |

Selection method: compare beginner-compatible editions within equipment and schedule groups. Prefer candidates with stronger ratings and audience evidence. Preserve a genuinely different use case when the most popular programs overlap. No composite score. This is a targeted sample, not a worldwide leaderboard.

| Other edition checked | Rating / 5 | Ratings | Athletes | Decision |
|---|---:|---:|---:|---|
| [Greg Nuckols Beginner Program](https://www.boostcamp.app/programs/greg-nuckols-beginner-program) | 4.2 | 379 | 14,765 | Strong reserve if gym coverage grows |
| [Phrak’s Greyskull LP](https://www.boostcamp.app/programs/greyskull-linear-progression) | 4.2 | 117 | 6,104 | Overlaps the gym strength slot |
| [Bodyweight Fitness Primer](https://www.boostcamp.app/programs/reddit-s-bodyweight-fitness-primer) | 4.2 | 56 | 7,748 | Different onboarding schedule |
| [Frankoman’s Dumbbell Only Split](https://www.boostcamp.app/programs/frankoman-s-dumbbell-only-split) | 4.1 | 47 | 3,241 | Same rating, smaller audience than Dumbbell PPL |
| [Fierce 5](https://www.boostcamp.app/programs/fierce-5) | 4.1 | 14 | 921 | Smaller two-day sample |

## Collection workflow

1. Record the edition URL, author or community, original publication where available, edition identifier, retrieval date, rating snapshot and precise location of each prescription. Use [Lift Vault](https://liftvault.com/search/) to locate author materials. Never transfer a rating to a different spreadsheet or variant. Verify qualifications, intended population, attribution and rights to store, adapt and display before importing. Keep unresolved cases in review.
2. Transcribe the small approved set manually into versioned staging records. Prefer an authorized structured export when available. [MuscleWiki API](https://api.musclewiki.com/documentation) can supply candidate metadata under an appropriate access agreement. Never merge similar names across providers automatically.
3. Store program version → weeks or rotation → sessions → ordered slots → set prescriptions. Keep source exercise ID as a string, original label, FiFB external ID, equipment, grouping, reps range or duration in seconds, effort target, rest seconds, per-side semantics and progression conditions. Preserve unknown values as null. Record the source locator and any reviewer decision separately.
4. Resolve approved external IDs to local UUIDs at import. Check equipment per exercise and derive session requirements from the selected variants. Separate required equipment from optional alternatives. Verify every week, slot, unit and progression against the same edition with a second reviewer.
5. Deduplicate by provider, source program ID and edition. Keep a content digest for change detection. New prescriptions require a new reviewed version. Changing popularity counts only updates the dated observation.
6. Reject publication on missing permissions, unresolved mappings, unsupported instructions or failed preview/save/reopen checks. Only then pin a version for adaptation. Popularity never becomes an exercise selection weight.

## Mapping trial

The [openGym routine](https://opengym.ch/routines/twice-a-week/) and its [structured export](https://opengym.ch/routines/plans/twice-a-week.opengym-plan.json) provide a useful parser test without comparable rating data. See the [eight-slot mapping audit](Workout_Routine_Mapping.json). It contains identifiers and review decisions only. No content is approved for production.

- Preserve leading zeros in exercise IDs. Map restSec to restSeconds. The timed slot uses sec instead of reps. Preserve the per-leg note separately. Verify the provider weekday convention before assigning FiFB weekdays.
- Against [FiFB V8](../server/flyway/sql/V8__core_exercise_catalog.sql), two named barbell lifts exceed the current beginner difficulty cutoff. Grip, attachment and lunge variants need review. The standing two-arm dumbbell press has no exact seed match.
- Dumbbell PPL exposes a similar problem. FiFB's Goblet Squat seed requires a kettlebell. A dumbbell variant needs its own verified equipment mapping.
- The [current workout payload](../server/src/modules/workoutPlans/workoutPlans.validation.ts) has single integer targets and a note. It cannot structurally preserve rep ranges, conditional progression or paired sets. Never collapse a range into a guessed fixed count. Verify full execution support or defer the edition.

For the first two-day demo, inspect the Minimum Effective Dose edition first. If it fails review, leave the demo unavailable until another complete two-day source qualifies. Do not compress a three-day program.

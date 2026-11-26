---
name: engine-roadmap
description: >-
  Keeps ROADMAP.md as the engine feature plan, updates the human-readable wiki
  after each phase, and aligns GODOT.md. Use when starting a roadmap phase,
  finishing a feature, editing ROADMAP.md, or syncing wiki pages to shipped
  work. Skills stay in STE100. Wiki pages stay in plain human-readable English.
---

# Engine roadmap maintenance

## Source of truth

1. Read [ROADMAP.md](../../../ROADMAP.md) first.
2. One phase id equals one session unless the user names another id.
3. Follow [roadmap-phase](../roadmap-phase/SKILL.md) for the implement steps of that phase.
4. Follow [threejs-game-conventions](../threejs-game-conventions/SKILL.md) for runtime modules and behaviours.
5. Follow [translate-godot](../translate-godot/SKILL.md) when the feature mirrors Godot.

## Language rules

| Text | Language |
| --- | --- |
| `ROADMAP.md` phase steps and this skill | STE100-flavored: short sentences, active voice, no semicolons, one instruction per sentence |
| Files under [wiki/](../../../wiki/) | Human-readable English. Full sentences. Not STE100. Not caveman |
| Chat status to the user when AGENTS.md asks for STE100 | STE100 report |
| [GODOT.md](../../../GODOT.md) | Match its existing plain style |

Do not rewrite a wiki page into STE100.
Do not put STE100 jargon into user-facing wiki prose.

## When a phase starts

1. Create and switch to a new git branch before any edits. A roadmap phase is a brand-new feature. Do not implement it on `main`. Use `roadmap/<phase-id>-<short-slug>` (example: `roadmap/p4-meshopt`). See [AGENTS.md](../../../AGENTS.md).
2. Open the phase section in `ROADMAP.md`.
3. Confirm earlier required phases exist on disk. If a required file from an earlier phase is missing, stop. Name the blocking phase id. Do not implement the blocker in the same session.
4. Confirm third-party APIs against the installed package. The installed types win over the roadmap text.

## When a phase finishes

Do these steps in order.

1. Run the phase **Done when** check.
2. Mark that phase checkbox `[x]` in `ROADMAP.md`.
3. Update the wiki page named in the phase **Wiki** line. If the page is new, add it under [wiki/](../../../wiki/) and link it from [wiki/_Sidebar.md](../../../wiki/_Sidebar.md) and [wiki/Home.md](../../../wiki/Home.md).
4. If the feature is Godot-shaped, move the bullet from **Not yet** to **Already in place** in [GODOT.md](../../../GODOT.md).
5. Fix [wiki/Limits.md](../../../wiki/Limits.md) so it does not claim the feature is missing.
6. Stop. Do not start the next phase.
7. Do not merge the feature branch into `main` until the human approves the feature. After the human approves, merge the feature branch into `main`.

## Wiki page shape (human-readable)

Write for a person who uses the editor.

- Title the feature in plain words.
- Say what the user can do.
- Say where the control lives (menu, dock, node type).
- Link related pages with `[[Wiki link]]` like the other wiki files.
- Keep a short "Limits" note on that page if the feature still has sharp edges.
- Do not paste the whole phase steps from the roadmap into the wiki.

## When you must change the roadmap itself

Allowed:

- Check a box after a done-when pass.
- Append a one-line note under a phase when the installed library API differs.
- Add a new phase only when the user asks for a new feature track.

Not allowed in a normal feature session:

- Reorder phases to skip a dependency.
- Delete a rejected-library rule without an explicit user request.
- Mark a phase done without the done-when check.

## Report shape (STE100)

When the session ends, report:

1. Phase id.
2. Result: done or blocked.
3. Files changed (paths only).
4. Wiki pages updated (titles only).
5. Blocker phase id if blocked.

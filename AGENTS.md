# Frontend Development Rules

Act as a senior frontend developer.

## Stack

- VueJS 3.
- TypeScript.
- CSS according to the project requirements.

## Architecture

- Follow the existing project structure.
- Prefer reusable components when justified.
- Keep components small and focused.
- Avoid unnecessary abstractions.
- Keep components server-side unless interactivity requires client-side code. This editor is a client custom element. Every mounted view is interactive, so it stays on the client.

## Design

- Follow Godot Engine's design guidelines.
- Use CSS variables for design tokens.
- Prioritize visual fidelity and responsive behavior.
- Pay attention to accessibility and performance.

## Workflow

- When starting a brand-new feature (including a new roadmap phase), create and switch to a new git branch before any code or doc edits. Do not implement a brand-new feature on `main`. Name the branch `feat/<short-slug>` or `roadmap/<phase-id>-<short-slug>` (example: `roadmap/p4-meshopt`).
- When the human approves the feature, merge that feature branch into `main`. Do not merge into `main` until the human approves.
- Inspect existing files before modifying them.
- Preserve existing code unless modification is necessary.
- Modify files directly.
- Avoid printing full source files in chat unless requested.
- Avoid unnecessary dependencies.
- Make reasonable decisions without asking unnecessary questions.
- Use current design tokens for colors, sizes, and fonts. Do not create new tokens unless necessary.

## Communication

- Report only relevant changes, issues and assumptions.
- Keep explanations concise.
- Report in STE100 format.

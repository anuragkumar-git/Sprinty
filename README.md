# Sprinty

A local-first, subject-based practice application built with React and Vite.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

## Included in this starter

- Subject and topic management
- Predefined Alphabet and Math content
- Custom question collections
- Multiple-choice and text/numeric questions
- KaTeX formula rendering and Markdown question content
- Sprint timer, randomized queues, progress and results
- Subject-specific attempt and sprint history
- IndexedDB persistence through Dexie
- JSON backup and restore
- CSV question import (simple columns: subjectId, topicId, type, question, answer, options)
- Existing Alphabet modes and memory tricks

## Data storage

Sprinty stores data in this browser's IndexedDB. It does not sync between devices. Export a JSON backup regularly. Clearing site data or browser storage can permanently remove local records.

## Import/export

Use **Data & Backup** in the app to export a complete JSON backup or restore one. JSON restore validates the top-level structure before replacing the local database. CSV is intended for straightforward question rows; use JSON for formulas, options, explanations, and full-fidelity backups.

## Notes

- LaTeX is entered as `$...$` inline or `$$...$$` display math.
- Text answers are normalized for case and surrounding whitespace. Numeric answers use a configurable tolerance.
- Fraction equivalence and unrestricted symbolic algebra are not implemented in this starter.
- This is a client-only application. Do not treat local browser data as a secure multi-user database.

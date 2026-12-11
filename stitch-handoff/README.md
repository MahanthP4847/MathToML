# Google Stitch Handoff Package — MATH to ML 🔺️

This folder wraps both standalone Next.js applications (`./student-portal/` on port `3000` and `./faculty-portal/` on port `3001`) for continuing visual design and UI iteration inside **Google Stitch**.

## Contents
- `DESIGN_TOKENS.json` — Exact color palettes (Blue for Student, Green for Faculty), typography, border rules, and Math-to-Code X-Ray semantic tokens.
- `STUDENT_PORTAL_STITCH_PROMPT.md` — Copy-pasteable Google Stitch prompt covering the Student Dashboard (Les Animals editorial hero + 3-Tier Bento Grid) and Interactive Topic Studio.
- `FACULTY_PORTAL_STITCH_PROMPT.md` — Copy-pasteable Google Stitch prompt covering the Faculty Cross-Subject Starter Kit and Live Class Confusion Heatmap.

## Recommended Workflow in Google Stitch
1. Open [Google Stitch](https://stitch.withgoogle.com/) and create two screens/projects (or two variants):
   - **Project 1 (Blue Theme):** Paste `STUDENT_PORTAL_STITCH_PROMPT.md`. Optionally attach a screenshot from `http://localhost:3000` for layout grounding.
   - **Project 2 (Green Theme):** Paste `FACULTY_PORTAL_STITCH_PROMPT.md`. Optionally attach a screenshot from `http://localhost:3001` for layout grounding.
2. When exporting updated components from Stitch back into this workspace:
   - Student components live in `../student-portal/src/components/`
   - Faculty components live in `../faculty-portal/src/components/faculty/`
   - Shared curriculum & TypeScript interfaces stay synchronized in `src/types/portal.ts` and `src/data/`.

## Local Commands
```powershell
# Student Portal (http://localhost:3000)
cd ..\student-portal; npm run dev

# Faculty Portal (http://localhost:3001)
cd ..\faculty-portal; npm run dev
```

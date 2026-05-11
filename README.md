# Logbook from Sheet

A pilot logbook viewer that reads flight data from a Google Spreadsheet and displays it as a sortable/filterable table with dashboards and reports.

Built with React, TypeScript, Vite, Tailwind CSS, and Recharts.

## Prerequisites

- Node.js 18+
- A Google Spreadsheet with your flight data (must be publicly accessible — "Anyone with the link can view")

## Google Sheet setup

The app reads data using Google's Visualization API (`gviz`), which requires no API key — only that the spreadsheet is shared publicly.

Your spreadsheet must follow this column layout (A–Z):

| Col | Field |
|-----|-------|
| A | Date (YYYY-MM-DD or DD/MM/YYYY) |
| B | Departure airport |
| C | Departure time |
| D | Arrival airport |
| E | Arrival time |
| F | Aircraft type |
| G | Aircraft registration |
| H | Single-engine time |
| I | Multi-engine time |
| J | Multi-pilot time |
| K | Total flight time |
| L | PIC name |
| M | Day takeoffs |
| N | Night takeoffs |
| O | Day landings |
| P | Night landings |
| Q | Night condition time |
| R | IFR condition time |
| S | PIC function time |
| T | Co-pilot function time |
| U | Dual function time |
| V | Instructor function time |
| W | Sim date |
| X | Sim type |
| Y | Sim time |
| Z | Remarks |

Time columns should use `H:MM:SS` format (e.g. `1:26:00`).

## Getting started

1. **Clone the repo**

   ```bash
   git clone https://github.com/<your-username>/logbook-from-sheet.git
   cd logbook-from-sheet
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and fill in your values:

   - `VITE_SHEET_ID` — the ID from your spreadsheet URL:
     `https://docs.google.com/spreadsheets/d/`**`<SHEET_ID>`**`/edit`
   - `VITE_SHEET_NAMES` — comma-separated names of the tabs to import (e.g. `2018-2021,2022-2025`)

4. **Start the dev server**

   ```bash
   npm run dev
   ```

   Open http://localhost:5173 in your browser.

## Building for production

```bash
npm run build
```

The output is in `dist/` — serve it with any static hosting (Vercel, Netlify, GitHub Pages, etc.).

Note: since the app fetches data client-side from Google Sheets, CORS rules apply. The gviz endpoint works from any origin, so no proxy is needed.

## Tech stack

- [Vite](https://vite.dev/) — build tool
- [React 19](https://react.dev/) — UI library
- [TypeScript](https://www.typescriptlang.org/) — type safety
- [Tailwind CSS 4](https://tailwindcss.com/) — styling
- [Recharts](https://recharts.org/) — charts
- [TanStack Table](https://tanstack.com/table) — data table
- [React Router](https://reactrouter.com/) — routing
- [Lucide](https://lucide.dev/) — icons

## License

MIT

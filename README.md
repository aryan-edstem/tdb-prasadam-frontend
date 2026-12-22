# Prasadam Pre-order

A web app for pre-ordering prasadam (temple food offerings) and collecting it at a temple counter. It runs against an in-memory mock API, so orders reset when the page reloads.

Built with React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod and Zustand.

## Setup

Requires Node.js 22.18 or later in the 22 line, or Node.js 24.

```
npm install
npm run dev
```

Open the address that the server prints, usually http://localhost:5173.

## Commands

| Command          | Purpose                          |
| ---------------- | -------------------------------- |
| `npm run dev`    | Start the development server     |
| `npm run build`  | Type-check and build for release |
| `npm run lint`   | Run ESLint                       |
| `npm test`       | Run the tests once               |
| `npm run format` | Format the code with Prettier    |

## Mock API failures

Each API call takes 200 to 1000 ms and fails 10% of the time. Set `VITE_API_FAILURE_RATE` in `.env.local` to a number from 0 to 1 to change the failure rate, then restart the development server:

```
VITE_API_FAILURE_RATE=0
```

## Folder structure

```
src
├── api/             types, seed data and the mock API
├── components/      item and order cards, order form, confirmation, cancel dialog and error message
├── pages/           items, cart and orders pages, with tests for each page and the full flow
├── App.tsx          page layout and routes
├── cartStore.ts     saved cart for each temple
├── formatRupees.ts  currency formatting
├── index.css        Tailwind and the theme colours
├── main.tsx         app entry point and providers
└── testSetup.ts     test matchers
```

## Pull requests

- [P1: Items list](https://github.com/aryan-edstem/tdb-prasadam-frontend/pull/1)
- [P2: Cart and order form](https://github.com/aryan-edstem/tdb-prasadam-frontend/pull/2)
- [P3: Order confirmation](https://github.com/aryan-edstem/tdb-prasadam-frontend/pull/3)
- [P4: Orders list](https://github.com/aryan-edstem/tdb-prasadam-frontend/pull/4)
- [P5: Mobile and accessibility](https://github.com/aryan-edstem/tdb-prasadam-frontend/pull/5)

See [CHANGELOG.md](CHANGELOG.md) for what each one added.

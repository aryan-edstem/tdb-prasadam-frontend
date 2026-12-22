# Prasadam Pre-order

A web app for pre-ordering prasadam (temple food offerings) and collecting it at a temple counter. It runs against an in-memory mock API, so orders reset when the page reloads.

Built with React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod and Zustand.

## Setup

Requires Node.js 22 or later.

```
npm install
npm run dev
```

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
├── App.tsx          page layout and routes
├── formatRupees.ts  currency formatting
├── main.tsx         app entry point and providers
└── testSetup.ts     test matchers
```

## Pull requests

Links are added here as problems are completed.

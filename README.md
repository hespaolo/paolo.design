# Paolo Design V2 React

A modern React application built with Vite, Three.js, and React Three Fiber. Portfolio site with multiple pages, 3D scenes, Match game, Design System, and Allarme Regio (Telegram-backed alarm).

## Features

- **Vite** – Fast build tool and development server
- **React 19** – Latest React with TypeScript
- **Three.js / React Three Fiber** – 3D scenes (Home sphere, World room)
- **React Router** – Client-side routing
- **Framer Motion & GSAP** – Animations
- **i18n** – English, Italian, Danish
- **Design tokens** – Centralized theming; source of truth is `src/index.css` `:root` (`src/design-tokens.json` is generated via `npm run tokens:generate`)
- **Tailwind CSS** – Utility-first styling
- **Express server** – Static serving + trigger-alarm API + Telegram webhook (Render)
- **Vercel serverless** – Alternative trigger-alarm API (`api/trigger-alarm.ts`)

## Pages & routes

| Route | Page | Description |
|-------|------|-------------|
| `/` | Redirect | → `/home` |
| `/home` | Home | Landing with PAOLO.DESIGN title and 3D |
| `/match` | Match | "Do we match" swipe cards |
| `/world` | World | "My World" 3D room scene |
| `/design-system` | DesignSystem | Design tokens and components showcase |
| `/allarme-regio` | AllarmeRegio | Alarm buzzer (calls trigger-alarm API) |
| `*` | NotFound | 404 page |

## Getting started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Environment**

   Copy `.env.example` to `.env` and set:

   - `TELEGRAM_BOT_TOKEN` – Bot token (backend only)
   - `VITE_ALARM_API_URL` – URL of trigger-alarm API (e.g. Render or Vercel)
   - Optional: `SUBSCRIBERS_FILE`, `ALLOWED_ORIGIN` (see `.env.example`)

3. **Run frontend (dev)**

   ```bash
   npm run dev
   ```

   Open `http://localhost:5173`.

4. **Run backend (dev)**

   ```bash
   npm run dev:server
   ```

   Server runs on port 3001 (serves static build + API). For local full-stack, build first (`npm run build`) then run the server.

## Project structure

```
src/
├── components/
│   ├── common/          # Button, BuzzerButton, ErrorBoundary, AlphaBanner
│   ├── home/            # ProjectsSection, WhoAmISection, Footer, etc.
│   ├── match/           # SwipeTinder, ExpandedProjectView, MatchTutorial
│   ├── navigation/     # Navbar, AnimatedTitle, LogoButton
│   └── world/           # MyRoomScene
├── contexts/            # ExpansionContext, ScrollContext
├── hooks/               # useTitleAnimation, useWebGLContext, usePerformance
├── pages/               # Home, Match, World, DesignSystem, AllarmeRegio, NotFound
├── utils/               # designTokens, preload, video, buildSwipeItem
├── data/                # matchItems.json, orbs.json
├── config/              # contact.ts
├── i18n/                # en, it, dk + index
├── assets/              # SVGs and static assets
├── design-tokens.json   # Design system tokens (GENERATED from index.css — npm run tokens:generate)
├── App.tsx
├── App.css
├── main.tsx
└── index.css

server/                  # Express app (static + API + Telegram webhook)
├── index.js
└── sentences.json

api/                     # Vercel serverless
└── trigger-alarm.ts

public/                  # Favicon, icons, audio, video, sitemap, _redirects, robots.txt
docs/                    # Developer docs (e.g. VIDEO_SETUP.md)
scripts/                 # Manual utilities
├── optimize-images.mjs  # WebP optimization (sharp)
└── cleanup-old-images.mjs
```

## Tech stack

- **Vite** – Build and dev server
- **React 19** – UI
- **TypeScript** – Type safety
- **Three.js** – 3D
- **React Three Fiber / Drei** – R3F integration
- **React Router DOM** – Routing
- **Framer Motion** – UI animations
- **GSAP** – Advanced animations
- **Tailwind CSS** – Styling
- **Design tokens** – `src/index.css` `:root` (source of truth) → generated `src/design-tokens.json` + `src/utils/designTokens.ts`
- **Express** – Node server (Render)
- **Vercel serverless** – Optional API deploy

## Deploy

- **Render** – `render.yaml`: build with `npm run build`, start with `npm run start`. Set env in dashboard: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_IDS` (or webhook), `VITE_ALARM_API_URL`.
- **Vercel** – SPA + `api/trigger-alarm.ts` serverless. Use `vercel.json` for SPA rewrites.

## Build

```bash
npm run build
```

Output in `dist/`. Run `npm run start` to serve it via Express.

## Scripts (manual)

- `scripts/optimize-images.mjs` – Optimize images in `public/` (WebP, sharp).
- `scripts/cleanup-old-images.mjs` – Remove legacy image formats after WebP conversion.

## Docs

- `docs/VIDEO_SETUP.md` – Video setup for MyRoomScene (TV in 3D room).
- `technical-decisions.md` – Project context and state for AI agents (read/update before and after each chat).

# DISTRICT — Experience Discovery & Outing Planning Platform

DISTRICT is a responsive web application built for a university Software Usability Design project. It streamlines discovering, comparing, planning, and booking local urban experiences across five Indian cities (Delhi, Chandigarh, Mumbai, Bengaluru, and Pune), reducing cognitive load and group decision friction.

## Key Features

- **Smart Discovery & Filtering**: Search with live suggestions, city switching, quick discovery modes, and desktop sidebar / mobile bottom-sheet filters (budget, date, distance, category, indoor/outdoor format, and group type).
- **AI Weekend Planner (OpenRouter + Local Fallback)**: Generates ordered Morning/Afternoon/Evening itineraries strictly from the curated local dataset with per-person and group budget estimates, reasoning, travel notes, and alternatives. Automatically falls back to a local recommendation engine if the OpenRouter API key is unset or unavailable.
- **Side-by-Side Comparison**: Compare up to 3 experiences across price, location, duration, rating, indoor/outdoor format, highlights, cancellation policy, and group fit, automatically highlighting the cheapest, best-rated, and preference-matched options.
- **Group Outing Plans & Voting**: Create named outing plans with date, group size, target budget, notes, interactive experience voting, and Web Share API / clipboard sharing.
- **Transparent Booking Flow & Digital Ticket**: 3-step booking flow with editable tickets/date/time, upfront price breakdown, unique booking ID generation, QR-style visual ticket, and `.ics` calendar export.
- **Authentication & Role-Based Access**: Frontend login, signup, forgot-password UI, session persistence, per-user saved items/bookings/plans/preferences, and role-based access to the Admin Dashboard.
- **Admin Dashboard**: Manage experiences (add, edit, delete, availability), bookings (filter, inspect, update status), users, lightweight SVG/CSS analytics, and data reset controls.
- **Light & Dark Theme**: Full dual-theme support with persistent toggle across both user and admin interfaces.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Backend**: Node.js, Express (`server.ts`), OpenRouter Chat Completions API (server-side proxy)
- **Persistence**: Browser `localStorage` (no external database required)

## Sample Test Accounts

Use these built-in accounts on the `/login` screen without registering:

- **Standard User**: `user@district.local` / `User123!`
- **Administrator**: `admin@district.local` / `DistrictAdmin123!`

## Local Setup & Running

1. Install dependencies:
   ```bash
   npm install
   ```

2. (Optional) Configure OpenRouter for live AI itinerary generation:
   Copy `.env.example` to `.env` and add your server-side key:
   ```bash
   cp .env.example .env
   ```
   ```env
   OPENROUTER_API_KEY=your_openrouter_api_key_here
   OPENROUTER_MODEL=openai/gpt-4o-mini
   PORT=3000
   ```
   *Note: If `OPENROUTER_API_KEY` is omitted, the AI Weekend Planner seamlessly uses the built-in local recommendation algorithm.*

3. Start the development server (Express API + Vite frontend on port 3000):
   ```bash
   npm run dev
   ```

4. Build for production and start the production server:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Deploying on Render (Single Web Service)

This repository includes a `render.yaml` blueprint configured for a single Node.js Web Service that serves both the `/api/recommend` backend and the compiled React SPA.

1. Push this repository to GitHub (never commit `.env`).
2. In Render, choose **New + -> Web Service** (or **Blueprint** using `render.yaml`) and connect your repo.
3. Configure:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Environment Variables**:
     - `NODE_ENV=production`
     - `OPENROUTER_API_KEY=your_key_here` *(optional — app falls back cleanly without it)*
     - `OPENROUTER_MODEL=openai/gpt-4o-mini`

## Prototype Limitations

- Authentication and user data persistence are simulated locally in `localStorage` for academic usability testing and are not intended as production security or multi-device cloud storage.
- Experience catalog entries, schedules, and bookings are simulated prototype data; no real payments or live venue reservations are processed.

# BloodLink

BloodLink is a responsive blood donor and emergency connection platform built with Next.js and Express.js.

## Structure

- `frontend/` - Next.js App Router interface
- `backend/` - Express REST API, Mongoose models and Socket.IO server

## Setup

1. Install dependencies:
   - From the project root, run `cd backend; npm install`
   - Then run `cd ..\frontend; npm install`
2. Set `MONGO_URI=mongodb://127.0.0.1:27017/BloodLinkDB` in `backend/.env`.
3. Ensure the local MongoDB service is running.
4. Seed sample donors: `cd backend; npm run seed:donors`
5. Start the API: `npm run dev` from `backend/`.
6. In a second terminal, start the frontend: `cd frontend; npm run dev`.
7. Open `http://localhost:3000`.

The seed command safely upserts 85 fictional records with `isDemo: true`; running it again does not create duplicates. Records use `example.com` emails and deliberately non-callable fictional phone values.

## Donor search

The Find Donors page loads MongoDB records from `GET /api/donors/search`. Filters include blood group, city, district, state, and availability. Results are paginated, and demo entries are labeled in the UI.

## API

The backend exposes authentication, donor, emergency request, notification and admin routes under `/api`. It uses HTTP-only cookies and JWT bearer tokens.

## Safety

BloodLink provides potential-donor matching for outreach only. Hospital professionals must verify medical compatibility and donor eligibility.

# Routewise API

A traffic-aware ETA service for Lagos commuters, built because official real-time transit data doesn't exist for most Nigerian cities the way it does elsewhere. Routewise combines live traffic data with crowdsourced incident reports (flooding, accidents, checkpoints) to give a more honest travel-time estimate than a generic maps app.

## The problem

Commuters in Lagos have no reliable way to know how long a trip will *actually* take. There's no public transit feed (no GTFS-equivalent) to build against, and generic routing APIs don't account for the kind of localized, fast-changing disruptions — flooding on a specific road, an accident, a checkpoint — that meaningfully change travel time day to day.

Routewise's answer: pair a traffic-aware baseline ETA with real-time, user-submitted incident data, and combine both into a single adjusted estimate.

## Features

- **Baseline ETA** — traffic-aware travel time between two points, via the TomTom Routing API
- **Incident reporting** — users can submit reports (flooding, accident, checkpoint) with location and timestamp
- **Nearby incident lookup** — radius-based search (Haversine distance) around a given point
- **Adjusted ETA** — baseline travel time plus a delay adjustment based on active incidents near the origin and destination

## Tech stack

- **NestJS** (TypeScript) — API framework
- **PostgreSQL** + **Prisma 6** — persistence
- **TomTom Routing API** — traffic-aware baseline ETAs
- **class-validator** — request validation

## API reference

### `GET /trips/eta`
Baseline travel time between two points, using live traffic data.

**Query params:** `originLat`, `originLong`, `destLat`, `destLong`

```
GET /trips/eta?originLat=6.5244&originLong=3.3792&destLat=6.4550&destLong=3.3841
```

```json
{
  "travelTimeInSeconds": 1348,
  "delayTimeInSeconds": 144
}
```

### `POST /trips/incidents`
Submit an incident report.

**Body:**
```json
{
  "type": "flooding",
  "latitude": 6.5244,
  "longitude": 3.3792
}
```

`type` must be one of: `flooding`, `accident`, `checkpoint`.

**Response:**
```json
{
  "id": "cmsk7gdat0000x531ev5kr3t0",
  "type": "flooding",
  "latitude": 6.5244,
  "longitude": 3.3792,
  "createdAt": "2026-08-08T10:02:40.085Z"
}
```

### `GET /trips/incidents/nearby`
Incidents within a radius of a given point.

**Query params:** `lat`, `long`, `radius` (optional, defaults to 2km)

```
GET /trips/incidents/nearby?lat=6.52&long=3.38&radius=2
```

Returns an array of matching incident objects.

### `GET /trips/adjusted-eta`
Baseline ETA adjusted for nearby active incidents near either the origin or destination.

**Query params:** `originLat`, `originLong`, `destLat`, `destLong`

```json
{
  "travelTimeInSeconds": 1332,
  "estTravelTime": 2421,
  "incidents": [
    { "type": "flooding", "latitude": 6.5244, "longitude": 3.3792 },
    { "type": "accident", "latitude": 6.455, "longitude": 3.3841 }
  ]
}
```

## Getting started

**Prerequisites:** Node.js, a local PostgreSQL instance, a TomTom API key ([developer.tomtom.com](https://developer.tomtom.com) — free tier, no card required).

```bash
git clone <repo-url>
cd routewise-api
npm install
```

Create a `.env` file:

```
DATABASE_URL="postgresql://YOUR_USER:YOUR_PASSWORD@localhost:5432/routewise"
TOMTOM_KEY=your_tomtom_key_here
```

Set up the database:

```bash
npx prisma migrate dev
```

Run the dev server:

```bash
npm run start:dev
```

The API will be available at `http://localhost:3000`.

## Design decisions & known limitations

- **No official transit data source exists for Lagos** — this shaped the whole project. Rather than build against an agency feed (the original US-transit-app plan), Routewise pairs a general-purpose traffic API with a crowdsourced incident layer, which is arguably more useful for this context anyway.
- **Incident matching is radius-based, not route-based.** v1 checks incidents near the origin and destination points, not along the full route path. A meaningfully more accurate version would buffer the actual route geometry — left as a future improvement.
- **Distance filtering happens in application code, not the database.** With Postgres + PostGIS this could be pushed into the query itself for better performance at scale. Fine for current data volume; worth revisiting if incident volume grows significantly.
- **No incident verification or decay yet.** Reports don't expire or get confirmed/disputed by other users — a real v2 feature, since stale reports would otherwise degrade trust in the adjusted ETA over time.

## Lessons learned

This project's backend work was straightforward. Getting Prisma set up was not — a `npm install prisma` without a pinned version pulled in Prisma 7, a major architectural rewrite (ESM-only client, mandatory driver adapters) that silently broke every assumption in the usual NestJS+Prisma setup flow. Several hours went into what looked like small, unrelated bugs before the actual root cause — a module system mismatch — surfaced. Rolling back to a pinned Prisma 6 resolved it immediately.

Takeaway: pin exact versions for foundational dependencies in a new project, especially ones with fast-moving major releases. `"prisma": "6.x.x"`, not left floating.
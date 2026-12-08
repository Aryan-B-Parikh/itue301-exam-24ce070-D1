# SwiftParcel Courier Booking & Tracking System

A full-stack courier booking, parcel tracking, and hub management platform built with React (Vite), Express.js, and MongoDB (Mongoose).

---

## MongoDB Setup

1. Ensure MongoDB (`mongod`) is installed and running locally on `127.0.0.1:27017` (or provide a MongoDB Atlas connection string).
2. Configure `/backend/.env` from `/backend/.env.example`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=replace_with_a_strong_secret_key
   ```
3. Seed the initial hubs (2 operational, 1 non-operational) and the delivery agent account (`agent@swiftparcel.com` / `Agent@123`):
   ```bash
   cd backend
   npm install
   node seed.js
   ```

---

## Running the Backend

The backend starts with `node server.js` or `npm start`:

```bash
cd backend
npm install
npm start
# or: node server.js
```

The Express API listens on `http://localhost:5000` (base path `/api/v1`).

---

## Running the Frontend

1. Configure `/frontend/.env` from `/frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
2. Install dependencies and start the Vite dev server (or build for production):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   To generate the production bundle:
   ```bash
   npm run build
   ```

---

## Richardson Maturity Model

**Level Reached: Level 2 (HTTP Verbs & Status Codes)**

The SwiftParcel API models distinct resources under `/api/v1/auth`, `/api/v1/hubs`, and `/api/v1/parcels` and uses appropriate HTTP verbs (`GET`, `POST`, `PATCH`) paired with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because JSON responses do not embed HATEOAS hypermedia links for state transitions.

---

## Frontend Bundle Size (Before vs. After Lazy Loading)

Measured via `npm run build` (`vite build`) in `/frontend`:

| Build Configuration | Main JS Bundle | Main Bundle Size (gzip) | Separate `AgentPanel` Chunk |
| --- | --- | --- | --- |
| Before (`AgentPanel` statically imported) | `dist/assets/index-CyLjWZEC.js` | `334.43 kB` (`107.73 kB`) | None (bundled in main) |
| After (`React.lazy` + `Suspense`) | `dist/assets/index-DpWgqQnA.js` | `333.34 kB` (`107.96 kB`) | `dist/assets/AgentPanel-QRF1XoZe.js` (`3.29 kB`, gzip: `1.23 kB`) |

---

## `GET /api/v1/hubs` Cache Timing Evidence

Measured across 3 cache misses (invalidated via `PATCH /api/v1/hubs/:id`) and 3 subsequent cache hits (`node-cache`, 60s TTL):

| Trial | Cache MISS (`X-Cache: MISS`) | Cache HIT (`X-Cache: HIT`) |
| --- | --- | --- |
| 1 | `2.10 ms` | `0.95 ms` |
| 2 | `2.29 ms` | `0.69 ms` |
| 3 | `1.81 ms` | `0.59 ms` |
| **Average** | **`2.07 ms`** | **`0.74 ms`** |

Serving `GET /api/v1/hubs` from `node-cache` in memory avoids querying MongoDB and deserializing documents on every request, cutting average response time from `2.07 ms` on a `MISS` to `0.74 ms` on a `HIT` (~2.8x faster).

---

## Scaling Analysis (3 Backend Instances Behind a Load Balancer)

With 3 Express instances behind a load balancer, `node-cache` breaks cache consistency because each instance holds its own isolated memory—invalidating `hubs:all` via `PATCH /api/v1/hubs/:id` on one instance leaves stale hub data cached on the other two—and the in-process `EventEmitter` only executes listeners inside the instance that handled `POST /api/v1/parcels`, losing uncompleted background notifications if that instance crashes or restarts. To scale safely, replace `node-cache` with a shared external cache such as **Redis** (single source of truth for cached keys and invalidation) and replace the in-process `EventEmitter` with a durable message broker/queue such as **BullMQ (Redis)**, **RabbitMQ**, or **Kafka** so any worker can process events reliably. Moving both cached state and async job state out of process memory preserves **stateless service design**, allowing any load-balanced instance to handle any request identically and scale horizontally without affinity or data loss.

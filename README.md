# 🦷 PerioCare Telehealth Platform

A complete, production-ready telehealth platform for dental clinics. Connects patients with their dentist via secure live video consultations.

## Architecture

```
telehealth-app/
├── src/                    # Main Next.js app (existing website + integrated telehealth)
├── telehealth-backend/     # Standalone Express + MongoDB + Socket.io backend
├── telehealth-frontend/    # Standalone React + Vite + Tailwind frontend
├── prisma/                 # Prisma schema (SQLite database)
└── index.ts                # Signaling server (port 3002, Socket.io WebRTC signaling)
```

### Three Deployment Options

| Option | Stack | Use Case |
|--------|-------|----------|
| **1. Integrated** | Next.js 16 + Prisma + SQLite (existing) | All-in-one solution with existing website |
| **2. Standalone Backend** | Express + MongoDB + Socket.io | Independent signaling & API server |
| **3. Standalone Frontend** | React + Vite + Tailwind | Independent patient/admin UI |

---

## Quick Start

### Prerequisites

- **Node.js 18+** (v20+ recommended)
- **Bun** (for the integrated Next.js app)
- **MongoDB** (Atlas free tier or local - required for standalone backend)

### Option 1: Integrated Next.js App (Primary)

```bash
# Install dependencies
bun install

# Setup database
cp .env .env.local   # Already done if .env.local exists
bunx prisma db push
bunx prisma generate

# Start the signaling server (port 3002)
bun run index.ts &

# Start Next.js dev server (port 3000)
bun run dev
```

**Access:**
- Website: http://localhost:3000
- Admin Panel: http://localhost:3000/admin
- Login: http://localhost:3000/login
- Register: http://localhost:3000/register
- Dashboard: http://localhost:3000/dashboard
- Video Room: http://localhost:3000/room/[roomId]

**Pre-seeded Admin Credentials:**
- Email: `dubeyperiodontist@gmail.com`
- Password: `1234567****####`

### Option 2: Standalone Backend

```bash
cd telehealth-backend
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret, etc.

npm install
npm run seed    # Seeds admin user
npm run dev     # Starts on port 5000
```

### Option 3: Standalone Frontend

```bash
cd telehealth-frontend
cp .env.example .env
# Edit .env with your backend URL and Google OAuth client ID

npm install
npm run dev     # Starts on port 3000 (proxied to backend :5000)
```

---

## Environment Variables

### Main App (.env.local)
| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | SQLite database path (`file:./custom.db`) | ✅ |
| `NEXTAUTH_SECRET` | JWT secret for NextAuth | ✅ |
| `NEXTAUTH_URL` | App URL (`http://localhost:3000`) | ✅ |
| `AUTH_GOOGLE_ID` | Google OAuth Client ID | For Google login |
| `AUTH_GOOGLE_SECRET` | Google OAuth Client Secret | For Google login |
| `NEXT_PUBLIC_SIGNALING_URL` | WebSocket signaling URL (`http://localhost:3002`) | For video calls |
| `MONGO_URI` | MongoDB connection string (optional, alongside Prisma) | Optional |

### Standalone Backend (telehealth-backend/.env)
| Variable | Description | Required |
|----------|-------------|----------|
| `PORT` | Server port (default: 5000) | ✅ |
| `MONGO_URI` | MongoDB connection string | ✅ |
| `JWT_SECRET` | JWT signing secret | ✅ |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID | For Google login |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret | For Google login |
| `FRONTEND_URL` | Frontend URL for CORS | ✅ |
| `TURN_URL` | TURN server URL (e.g., `turn:your.server:3478`) | For video relay |
| `TURN_USERNAME` | TURN server username | For video relay |
| `TURN_CREDENTIAL` | TURN server credential | For video relay |

### Standalone Frontend (telehealth-frontend/.env)
| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_API_URL` | Backend API URL | ✅ |
| `VITE_WS_URL` | WebSocket URL | ✅ |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID | For Google login |
| `VITE_TURN_URL` | TURN server URL | For video relay |
| `VITE_TURN_USERNAME` | TURN server username | For video relay |
| `VITE_TURN_CREDENTIAL` | TURN server credential | For video relay |

---

## Features

### Complete Authentication
- **Email/Password** registration and login
- **Google OAuth 2.0** one-click sign in
- JWT-based sessions (httpOnly cookies)
- Password hashing with bcrypt (12 rounds)
- Role-based access (admin/patient/USER)

### Appointment System
- Patients book appointments with date/time/reason
- Admin reviews and confirms appointments
- Confirmed appointments automatically get a unique video room ID
- Full CRUD with status tracking (PENDING → CONFIRMED → COMPLETED)

### Live Video Consultations (WebRTC)
- **Bi-directional audio/video** between doctor and patient
- **Mesh topology** (each peer connects to every other peer)
- **Simple-peer** library for WebRTC peer connections
- **Socket.io** signaling server for room management
- Room capacity: up to 4 participants (doctor + patient + 2 assistants)
- Mute/unmute microphone, toggle camera, hang up controls
- In-room text chat
- Google STUN servers included; TURN server configurable

### Admin Dashboard
- View all appointments with filters
- Confirm/reject appointment requests
- Start video sessions from confirmed appointments
- Patient queue management
- Live session controls (go-live, end session)

### Patient Dashboard
- View personal appointments with status badges
- Book new appointments
- Join video rooms for confirmed appointments
- Profile management

### Security
- HTTP security headers (Helmet)
- CORS configured for frontend origin
- Rate limiting on auth routes
- Input validation (client + server)
- JWT token authentication
- httpOnly cookies for token storage
- Password hashing with bcrypt

---

## Setting Up Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Navigate to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth 2.0 Client ID**
5. Application type: **Web application**
6. Add authorized JavaScript origins:
   - `http://localhost:3000` (development)
   - `https://your-domain.com` (production)
7. Add authorized redirect URIs:
   - `http://localhost:3000` (development)
   - `https://your-domain.com` (production)
8. Copy **Client ID** and **Client Secret** to your `.env` file

---

## Setting Up MongoDB Atlas (Free Tier)

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Sign up and create a free cluster (M0 sandbox)
3. In **Network Access**, add `0.0.0.0/0` (allow all) or your IP
4. In **Database Access**, create a database user with password
5. Click **Connect** → **Connect your application**
6. Copy the connection string and replace `<username>` and `<password>`
7. Add to your `.env` as `MONGO_URI`

---

## Setting Up a Free TURN Server (Metered.ca)

For production video calls behind NAT/firewalls, a TURN server is essential:

1. Go to [Metered.ca](https://metered.ca/) (free tier: 1GB/month)
2. Sign up and get your TURN credentials
3. Add to your `.env`:
   ```
   TURN_URL=turn:your-turn-server.metered.live:443?transport=tcp
   TURN_USERNAME=your_username
   TURN_CREDENTIAL=your_credential
   ```
4. For the frontend, prefix with `VITE_`:
   ```
   VITE_TURN_URL=turn:...
   VITE_TURN_USERNAME=...
   VITE_TURN_CREDENTIAL=...
   ```

---

## Deployment

### Backend (Render/Railway)

1. Push the `telehealth-backend/` code to GitHub
2. On Render: **New Web Service** → Connect repo
3. Set:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
4. Add all environment variables from `.env.example`
5. Deploy

### Frontend (Vercel/Netlify)

1. Push the `telehealth-frontend/` code to GitHub
2. On Vercel: Import project → Set framework to **Vite**
3. Add environment variables (with `VITE_` prefix)
4. Deploy
5. Add the production domain to Google OAuth authorized origins

### Integrated Next.js App (Vercel)

1. Push the full repository to GitHub
2. On Vercel: Import project → Framework: **Next.js**
3. Set environment variables from `.env.local`
4. Set `DATABASE_URL` to a hosted SQLite or consider PostgreSQL
5. Deploy

---

## Testing the Complete Flow

1. **Admin Login:**
   - Navigate to `/login`
   - Sign in with `dubeyperiodontist@gmail.com` / `1234567****####`

2. **Create Patient Account:**
   - Open incognito window
   - Navigate to `/register`
   - Create a new account with email/password or Google

3. **Book Appointment:**
   - Patient logs in and goes to `/dashboard`
   - Clicks "Book New" and fills in date/time/reason
   - Appointment appears with "pending" status

4. **Confirm Appointment (Admin):**
   - Admin goes to `/admin`
   - Finds the pending appointment in the appointments tab
   - Clicks "Approve" (automatically generates a roomId)

5. **Start Video Session (Admin):**
   - Admin refreshes and sees "Video Call" button
   - Clicks it to open the video room in a new tab

6. **Join Video Session (Patient):**
   - Patient refreshes `/dashboard`
   - Sees "Join Room" button on their confirmed appointment
   - Clicks it to join the video room

7. **Verify 2-Way Video:**
   - Both admin and patient should see each other's video
   - Test mute/unmute and camera toggle
   - Test chat messages

8. **Room Limit:**
   - Open 4+ tabs to verify room is full at 4 participants

---

## Signaling Server (WebRTC)

The signaling server runs on **port 3002** (`index.ts`) and handles:
- Room/session creation and management
- Participant join/leave with approval queue
- WebRTC offer/answer/ICE candidate relay
- In-room chat messaging
- Session controls (go-live, end, mute, remove)
- Room capacity enforcement (max 4 participants)
- Scheduled sessions with one-time tokens

Start it with:
```bash
bun run index.ts
# or
npx tsx index.ts
```

---

## Troubleshooting

### Signaling server not connecting
```bash
# Verify the server is running
curl http://localhost:3002/
# Check for port conflicts
netstat -ano | findstr :3002
```

### Prisma issues
```bash
# Regenerate client after schema changes
bunx prisma generate
# Push schema to database
bunx prisma db push
```

### Next.js build fails
```bash
# Clear cache
bun run build
```

### WebRTC video not working
- Ensure camera/mic permissions are granted in browser
- Check that signaling server is running (port 3002)
- For cross-network calls, configure a TURN server
- Check browser console for WebRTC errors

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| **Frontend (Integrated)** | Next.js 16, React 19, Tailwind CSS v4, Framer Motion |
| **Frontend (Standalone)** | React 18, Vite, Tailwind CSS v3 |
| **Backend (Integrated)** | Next.js API Routes, Prisma, SQLite |
| **Backend (Standalone)** | Express.js, Mongoose, MongoDB |
| **Auth (Integrated)** | NextAuth v4 (Credentials + Google) |
| **Auth (Standalone)** | JWT + bcrypt + Google OAuth |
| **Real-time** | Socket.io (WebRTC signaling) |
| **WebRTC** | Simple-peer, RTCPeerConnection |
| **Database** | SQLite (default) / MongoDB (optional) |
| **Styling** | Tailwind CSS + Lucide Icons |

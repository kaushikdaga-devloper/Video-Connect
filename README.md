# Video Connect

Video Connect is a full-stack video conferencing platform for creating, managing, and joining real-time online meetings. It includes secure authentication, LiveKit-powered audio/video rooms, host controls, chat, waiting rooms, and meeting history.

## Features at a Glance

- Secure user registration and login using JWT authentication
- Create meetings with unique meeting IDs
- Optional meeting passcodes
- Open join policy or host-controlled waiting room
- Real-time video, audio, and screen sharing with LiveKit
- In-meeting chat using Socket.IO
- Host controls to admit, reject, mute, stop video, kick users, and transfer host access
- Meeting timer with automatic meeting duration handling
- Live participant tracking and peak participant count
- Dashboard for scheduled, active, completed, and deleted meetings
- PostgreSQL database integration through Prisma
- Redis-backed live meeting state for production scalability

---

## Project Overview

Video Connect is designed to provide a meeting experience similar to modern video conferencing tools. A signed-in user can create and start a meeting, share the meeting ID with others, and manage participants during the call.

The application separates long-term data such as users and meeting history from short-term live meeting state. PostgreSQL stores persistent data, while Redis can store active meeting data such as participants, host permissions, media permissions, and room settings.

LiveKit handles the real-time media connection, including video, audio, and screen-share tracks. Socket.IO handles real-time application events such as chat messages, waiting-room notifications, host controls, participant actions, and meeting updates.

---

## Development Time

**Time taken to build: 15 days**

The project was developed over 15 days, covering UI development, backend APIs, authentication, database setup, real-time communication, LiveKit integration, host controls, testing, and deployment-ready configuration.

---

## Main Features

### Authentication

- User registration and login
- Password hashing with bcrypt
- JWT-based authentication
- Cookie-based and Bearer-token authentication support
- Protected dashboard and meeting-management routes

### Meeting Management

- Create a meeting with a title
- Generate a unique numeric meeting ID
- Add an optional passcode
- Choose an open meeting or waiting-room join policy
- Start, end, and delete meetings
- View created meetings and meeting history
- Track meeting duration, end reason, and participant counts

### Real-Time Video Meetings

- Real-time video and audio calling through LiveKit
- Participant video grid
- Microphone and camera controls
- Screen sharing
- Live connection-status handling
- Secure, server-generated LiveKit access tokens

### Waiting Room

- Guests can request entry before joining
- Hosts receive waiting-room notifications
- Hosts can admit or reject guests
- Waiting users receive real-time admission updates

### Host Controls

- Mute or unmute individual participants
- Disable or enable participant video
- Mute all participants
- Stop all participant videos
- Allow or restrict screen sharing
- Kick participants from a meeting
- Transfer host privileges to another signed-in participant
- Enable or disable meeting chat

### Chat and Participant Experience

- Real-time group chat
- Active participant list
- Participant pinning
- Meeting timer display
- Join and leave notifications
- Permission-aware media controls

---

## Architecture

```text
┌──────────────────────────────────────────────────┐
│                    React Frontend                 │
│  Vite + React Router + LiveKit Components + UI    │
└───────────────┬──────────────────────┬────────────┘
                │ REST APIs            │ Socket.IO events
                ▼                      ▼
┌──────────────────────────────────────────────────┐
│                Node.js / Express Backend          │
│ Authentication • Meeting APIs • Host Controls     │
│ Token Generation • Socket.IO Signaling            │
└───────┬──────────────────┬─────────────────┬──────┘
        │                  │                 │
        ▼                  ▼                 ▼
┌───────────────┐  ┌───────────────┐  ┌───────────────┐
│ PostgreSQL /  │  │ Redis Runtime │  │ LiveKit Cloud │
│ Prisma ORM    │  │ Meeting State │  │ Audio / Video │
└───────────────┘  └───────────────┘  └───────────────┘
```

### How It Works

1. A user registers or logs in.
2. The host creates a meeting and receives a unique meeting ID.
3. The host starts the meeting from the dashboard.
4. Guests join using the meeting ID and passcode, if enabled.
5. If the waiting room is enabled, the host admits or rejects guests.
6. The backend creates secure LiveKit tokens for admitted participants.
7. LiveKit connects participants for audio, video, and screen sharing.
8. Socket.IO synchronizes chat, host actions, room settings, and participant updates.
9. When the host ends the meeting, its status and duration are saved in PostgreSQL.

---

## Technology Stack

### Frontend

- React 19
- Vite
- React Router
- LiveKit React Components
- LiveKit Client SDK
- Socket.IO Client
- Bootstrap
- Sass
- React Icons

### Backend

- Node.js
- Express.js
- Socket.IO
- JSON Web Tokens (JWT)
- bcrypt / bcryptjs
- Cookie Parser
- CORS
- dotenv

### Database and Real-Time Services

- PostgreSQL
- Prisma ORM
- Redis
- LiveKit

### Testing

- Node.js built-in test runner
- Meeting runtime tests
- Meeting policy tests
- LiveKit permission tests
- Prisma setup tests
- Integration tests

---

## Project Structure

```text
Video-Connect/
│
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable meeting, chat, participant, and control UI
│   │   ├── pages/            # Login, dashboard, create, join, and meeting pages
│   │   ├── layout/           # Navigation bar and footer
│   │   ├── styles/           # CSS and SCSS styles
│   │   ├── App.jsx           # Application routes and protected-route logic
│   │   └── main.jsx          # React application entry point
│   ├── public/               # Static assets
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── controller/           # Authentication and meeting business logic
│   ├── routes/               # API route definitions
│   ├── middleware/           # JWT authentication middleware
│   ├── livekit/              # LiveKit token and room-service logic
│   ├── lib/                  # Prisma and active meeting runtime services
│   ├── utils/                # Meeting timer utility
│   ├── prisma/
│   │   └── schema.prisma     # PostgreSQL database schema
│   ├── test/                 # Automated tests
│   ├── app.js                # Express and Socket.IO server entry point
│   └── package.json
│
└── README.md
```

---

## Important Backend Modules

- `controller/authController.js` — Registration, login, logout, and current-user logic
- `controller/meetingController.js` — Meeting creation, joining, waiting-room flow, tokens, and host actions
- `routes/authRoute.js` — Authentication API endpoints
- `routes/meetingRoutes.js` — Meeting API endpoints
- `livekit/livekitService.js` — LiveKit token generation and participant permissions
- `lib/meetingRuntime.js` — Active meeting state, participant permissions, and Redis support
- `prisma/schema.prisma` — User and meeting database models
- `app.js` — Express server, Socket.IO events, host controls, and server startup

---

## Database Models

### User

Stores registered user data:

- Unique user ID
- Username
- Email address
- Hashed password
- Account creation and update timestamps

### Meeting

Stores meeting details:

- Unique meeting ID
- Meeting title
- Host user ID
- Optional passcode
- Join policy
- Meeting status
- Start and end timestamps
- Meeting duration
- Participant count and peak participant count
- Waiting-room participants
- Recording status field

---

## Environment Variables

Create a `.env` file inside the `backend` folder:

```env
PORT=8000
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE"
JWT_SECRET="your_secure_jwt_secret"
LIVEKIT_URL="wss://your-livekit-server-url"
LIVEKIT_API_KEY="your_livekit_api_key"
LIVEKIT_API_SECRET="your_livekit_api_secret"
REDIS_URL="redis://localhost:6379"
NODE_ENV="development"
```

Create a `.env` file inside the `frontend` folder:

```env
VITE_API_URL="http://localhost:8000"
```

> `REDIS_URL` is recommended for production. During local development, the project can use in-memory active meeting state when Redis is not configured.

---

## Installation and Setup

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd Video-Connect
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Configure Backend Environment Variables

Create the `backend/.env` file using the variables listed above.

### 4. Generate Prisma Client and Prepare the Database

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 5. Start the Backend Server

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:8000
```

### 6. Install Frontend Dependencies

Open a new terminal:

```bash
cd frontend
npm install
```

### 7. Start the Frontend

```bash
npm run dev
```

Open the local URL shown by Vite in your browser.

---

## Available Scripts

### Backend

```bash
npm run dev
npm start
npm test
npm run test:integration
npm run prisma:generate
npm run prisma:migrate
npm run db:push
```

### Frontend

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

---

## API Overview

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/register` | Create a new account |
| POST | `/login` | Log in to an account |
| POST | `/logout` | Log out of the current account |
| GET | `/me` | Get the authenticated user |

### Meetings

| Method | Endpoint | Description |
|---|---|---|
| POST | `/meeting/create` | Create a meeting |
| POST | `/meeting/join` | Request to join a meeting |
| POST | `/meeting/:meeting_id/start` | Start a meeting |
| POST | `/meeting/:meeting_id/end` | End a meeting |
| DELETE | `/meeting/:meeting_id` | Delete a meeting |
| GET | `/meeting/history` | Get host meeting history |
| GET | `/meeting/:meeting_id/join-info` | Get public meeting information |
| GET | `/meeting/:meeting_id/token` | Get a meeting access token |
| GET | `/meeting/:meeting_id/waiting` | Get waiting participants |
| POST | `/meeting/:meeting_id/admit` | Admit a waiting participant |
| POST | `/meeting/:meeting_id/reject` | Reject a waiting participant |
| POST | `/meeting/:meeting_id/kick` | Remove an active participant |

---

## Future Improvements

- Meeting recording and playback
- Scheduled meetings with calendar integration
- Email invitations
- File sharing during meetings
- Breakout rooms
- Better mobile optimization
- Host analytics dashboard
- Meeting transcription and captions

---

## Author

**Kaushik Kumar Daga**

---

## License

This project is licensed under the ISC License.

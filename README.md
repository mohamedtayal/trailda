# HeartLink - Dating Web App MVP

A secure, responsive dating web application with real-time messaging.

---

## 1. MVP Overview

### Feature List (MVP)
- User authentication (signup/login/logout with JWT + HTTP-only cookies)
- Profile creation and editing (photos, bio, preferences)
- Discovery feed with like/pass functionality
- Mutual matching system
- Real-time messaging between matches (WebSocket)
- Block/unmatch/report functionality
- Mobile-first responsive design

### User Flows
- **Onboarding**: Landing → Signup → Profile creation (name, age, gender, photos) → Discovery
- **Discovery**: Browse profiles → Like/Pass → Match notification popup
- **Matching**: View matches list → Start conversation
- **Messaging**: Real-time chat with matches, typing indicators
- **Safety**: Block user → Report user → Unmatch (all enforce server-side)

---

## 2. Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + Vite + TailwindCSS + Lucide Icons |
| Backend | Node.js + Express 4 + Socket.io |
| Database | SQLite (better-sqlite3) - swap to PostgreSQL for prod |
| Realtime | Socket.io WebSockets |
| Auth | JWT + bcryptjs + HTTP-only cookies |
| Validation | express-validator |
| Security | Helmet, CORS, Rate limiting |

---

## 3. Project Structure

```
dating-app/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── profileController.js
│   │   │   ├── photoController.js
│   │   │   ├── discoveryController.js
│   │   │   ├── likeController.js
│   │   │   ├── matchController.js
│   │   │   ├── messageController.js
│   │   │   └── safetyController.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── validation.js
│   │   │   └── security.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── profile.js
│   │   │   ├── photos.js
│   │   │   ├── discovery.js
│   │   │   ├── likes.js
│   │   │   ├── matches.js
│   │   │   └── safety.js
│   │   ├── services/
│   │   │   └── socketService.js
│   │   ├── utils/
│   │   │   └── helpers.js
│   │   └── index.js
│   ├── migrations/
│   │   └── run.js
│   ├── seeds/
│   │   └── run.js
│   ├── tests/
│   │   └── auth.test.js
│   ├── data/           (created at runtime)
│   ├── uploads/        (created at runtime)
│   ├── .env
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── Layout.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── SocketContext.jsx
│   │   ├── pages/
│   │   │   ├── Landing.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── Onboarding.jsx
│   │   │   ├── Discovery.jsx
│   │   │   ├── Matches.jsx
│   │   │   ├── Chat.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── Settings.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── public/
│   ├── index.html
│   └── package.json
└── README.md
```

---

## 4. Database Schema

### Tables

```sql
-- Users: Core authentication
users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at DATETIME,
  updated_at DATETIME,
  last_active DATETIME,
  is_verified INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1
)

-- Profiles: User profile data
profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT UNIQUE REFERENCES users(id),
  name TEXT NOT NULL,
  birthdate DATE NOT NULL,
  gender TEXT NOT NULL,
  bio TEXT,
  location TEXT,
  looking_for TEXT,
  min_age INTEGER DEFAULT 18,
  max_age INTEGER DEFAULT 99,
  max_distance INTEGER DEFAULT 100
)

-- Photos: User photos (max 6)
photos (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  url TEXT NOT NULL,
  is_primary INTEGER DEFAULT 0,
  position INTEGER DEFAULT 0
)

-- Likes: Like/pass actions
likes (
  id TEXT PRIMARY KEY,
  from_user_id TEXT REFERENCES users(id),
  to_user_id TEXT REFERENCES users(id),
  is_like INTEGER NOT NULL,  -- 1=like, 0=pass
  created_at DATETIME,
  UNIQUE(from_user_id, to_user_id)
)

-- Matches: Mutual likes
matches (
  id TEXT PRIMARY KEY,
  user1_id TEXT REFERENCES users(id),
  user2_id TEXT REFERENCES users(id),
  created_at DATETIME,
  is_active INTEGER DEFAULT 1,
  UNIQUE(user1_id, user2_id)
)

-- Messages: Chat messages
messages (
  id TEXT PRIMARY KEY,
  match_id TEXT REFERENCES matches(id),
  sender_id TEXT REFERENCES users(id),
  content TEXT NOT NULL,
  created_at DATETIME,
  read_at DATETIME
)

-- Blocks: Blocked users
blocks (
  id TEXT PRIMARY KEY,
  blocker_id TEXT REFERENCES users(id),
  blocked_id TEXT REFERENCES users(id),
  created_at DATETIME,
  UNIQUE(blocker_id, blocked_id)
)

-- Reports: User reports
reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT REFERENCES users(id),
  reported_id TEXT REFERENCES users(id),
  reason TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending'
)
```

### Indexes
- `idx_profiles_user_id` on profiles(user_id)
- `idx_photos_user_id` on photos(user_id)
- `idx_likes_from_user` on likes(from_user_id)
- `idx_likes_to_user` on likes(to_user_id)
- `idx_matches_user1` on matches(user1_id)
- `idx_matches_user2` on matches(user2_id)
- `idx_messages_match` on messages(match_id)
- `idx_blocks_blocker` on blocks(blocker_id)
- `idx_blocks_blocked` on blocks(blocked_id)

---

## 5. API Specification

### Auth Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Create account |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Get current user |

**POST /api/auth/signup**
```json
// Request
{ "email": "user@example.com", "password": "password123" }

// Response 201
{ "success": true, "data": { "userId": "uuid", "token": "jwt" } }
```

**POST /api/auth/login**
```json
// Request
{ "email": "user@example.com", "password": "password123" }

// Response 200
{ "success": true, "data": { "user": {...}, "hasProfile": true, "token": "jwt" } }
```

### Profile Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/profile` | Create profile |
| PUT | `/api/profile` | Update profile |
| GET | `/api/profile/me` | Get own profile |
| GET | `/api/profile/:id` | Get user profile |

**POST /api/profile**
```json
// Request
{
  "name": "Alice",
  "birthdate": "1995-03-15",
  "gender": "female",
  "bio": "Love hiking",
  "looking_for": "male"
}

// Response 201
{ "success": true, "data": { "id": "uuid", "name": "Alice", ... } }
```

### Photo Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/photos` | Get my photos |
| POST | `/api/photos` | Upload photo (multipart) |
| DELETE | `/api/photos/:id` | Delete photo |
| PUT | `/api/photos/:id/primary` | Set primary photo |

### Discovery Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/discovery` | Get discovery feed |
| GET | `/api/discovery/:id` | Get profile detail |

**GET /api/discovery?limit=10&offset=0**
```json
// Response 200
{
  "success": true,
  "data": {
    "profiles": [
      { "user_id": "uuid", "name": "Bob", "age": 28, "photos": [...] }
    ],
    "hasMore": true
  }
}
```

### Like Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/users/:id/like` | Like user |
| POST | `/api/users/:id/pass` | Pass user |
| GET | `/api/users/liked-me` | Get users who liked me |

**POST /api/users/:id/like**
```json
// Response 200
{ "success": true, "data": { "liked": true, "isMatch": true, "match": {...} } }
```

### Match Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/matches` | Get all matches |
| GET | `/api/matches/:id` | Get match detail |
| DELETE | `/api/matches/:id` | Unmatch |

### Message Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/matches/:id/messages` | Get messages |
| POST | `/api/matches/:id/messages` | Send message |
| PUT | `/api/matches/:id/messages/read` | Mark as read |

**POST /api/matches/:id/messages**
```json
// Request
{ "content": "Hey! How are you?" }

// Response 201
{ "success": true, "data": { "id": "uuid", "content": "Hey!", "sender_id": "uuid" } }
```

### Safety Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/safety/blocked` | Get blocked users |
| POST | `/api/safety/block/:id` | Block user |
| DELETE | `/api/safety/block/:id` | Unblock user |
| POST | `/api/safety/report/:id` | Report user |

**POST /api/safety/report/:id**
```json
// Request
{ "reason": "harassment", "description": "Sent inappropriate messages" }

// Response 200
{ "success": true, "message": "Report submitted. User has been blocked." }
```

---

## 6. Run Instructions

### Prerequisites
- Node.js 18+
- npm or yarn

### Install & Setup

```bash
# Clone and enter directory
cd dating-app

# Backend setup
cd backend
npm install
cp .env.example .env  # Already done, but verify
npm run db:migrate
npm run db:seed

# Frontend setup
cd ../frontend
npm install
```

### Start Development Servers

```bash
# Terminal 1 - Backend
cd backend
npm run dev
# Runs on http://localhost:3001

# Terminal 2 - Frontend
cd frontend
npm run dev
# Runs on http://localhost:5173
```

### Test Accounts (after seeding)
All passwords: `password123`
- alice@example.com
- bob@example.com
- carol@example.com
- david@example.com
- emma@example.com

---

## 7. Test Checklist

### Manual Tests
- [ ] Signup with new email
- [ ] Signup rejects duplicate email
- [ ] Signup rejects weak password
- [ ] Login with valid credentials
- [ ] Login rejects invalid credentials
- [ ] Create profile with photos
- [ ] Edit profile
- [ ] Discovery shows other users
- [ ] Like creates match when mutual
- [ ] Pass removes from feed
- [ ] Matches list shows all matches
- [ ] Send message in chat
- [ ] Receive message in real-time
- [ ] Block user removes from feed/matches
- [ ] Report user auto-blocks
- [ ] Unmatch removes conversation
- [ ] Logout clears session

### Automated Tests
```bash
cd backend
npm test
```

---

## 8. Security Notes

### Implemented Protections
- Password hashing with bcrypt (12 rounds)
- JWT in HTTP-only cookies (not localStorage)
- CORS restricted to frontend origin
- Helmet security headers
- Rate limiting (100 req/15min general, 10 req/hr auth)
- Message rate limiting (30/min per user)
- Input validation on all endpoints
- SQL injection prevention (parameterized queries)
- File upload restrictions (type, size)
- Block enforcement on all interactions
- XSS prevention (React escaping + CSP headers)

### Production Hardening
- [ ] Change JWT_SECRET to strong random value
- [ ] Enable HTTPS only
- [ ] Set secure cookie flags
- [ ] Add CSRF tokens for mutations
- [ ] Implement email verification
- [ ] Add photo moderation
- [ ] Set up database backups
- [ ] Add request logging/monitoring
- [ ] Implement account deletion
- [ ] Add 2FA option

---

## 9. Environment Variables

```env
# Server
PORT=3001
NODE_ENV=development|production

# JWT (CHANGE IN PRODUCTION!)
JWT_SECRET=your-256-bit-secret
JWT_EXPIRES_IN=7d

# Database
DATABASE_URL=./data/heartlink.db

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173

# File uploads
MAX_FILE_SIZE=5242880
UPLOAD_DIR=./uploads
```

---

## License
MIT

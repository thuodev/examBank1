# ExamBank

A platform for students to share and access past exam papers. Built with React (Vite), Express, PostgreSQL (Neon), and Cloudflare R2.

## Features

- 📚 Browse papers by course, year, exam type
- 🔍 Search with shareable URLs
- 📤 Upload papers (PDF or images merged to PDF)
- 🔄 Duplicate detection via SHA-256
- 👍 Upvote papers and requests
- 🚩 Report papers (auto-flag at 3 reports)
- 📋 Wanted papers board
- 🏆 Leaderboard
- 👤 User profiles
- 🛡️ Moderation tools

## Tech Stack

### Backend
- Express.js (ES modules)
- PostgreSQL (Neon) with `pg`
- JWT + bcrypt authentication
- Joi request validation
- Cloudflare R2 (S3-compatible) for file storage
- Plain SQL (no ORM)

### Frontend
- React 18 + Vite
- React Router v6
- Plain CSS with CSS variables (Ink & Amber theme)
- Axios for API calls
- pdf-lib for client-side PDF merging
- date-fns for date formatting

## Project Structure

```
exambank/
├── backend/
│   ├── schema.sql          # Database schema
│   ├── seed.sql            # Sample data
│   ├── package.json
│   └── src/
│       ├── server.js       # Entry point
│       ├── app.js          # Express app
│       ├── config/         # env, db, storage
│       ├── routes/         # API routes
│       ├── validators/     # Joi schemas
│       ├── controllers/    # Request handlers
│       ├── models/         # Database operations
│       ├── services/       # Storage, file processing
│       └── middleware/     # Auth, validation, errors
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api/            # API clients
        ├── context/        # React context
        ├── components/     # Reusable components
        ├── pages/          # Page components
        ├── utils/          # Helpers
        └── styles/         # CSS theme
```

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL database (Neon recommended)
- Cloudflare R2 account (or Supabase Storage as fallback)

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment file and fill in values
cp .env.example .env

# Run database schema on Neon
psql $DATABASE_URL -f schema.sql

# (Optional) Seed sample data
psql $DATABASE_URL -f seed.sql

# Start development server
npm run dev
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start development server
npm run dev
```

### Environment Variables

#### Backend (.env)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `JWT_SECRET` | Secret for signing JWTs (64+ chars) |
| `JWT_EXPIRES_IN` | Token expiry (default: 7d) |
| `FRONTEND_URL` | Frontend origin for CORS |
| `R2_ACCOUNT_ID` | Cloudflare R2 account ID |
| `R2_ACCESS_KEY_ID` | R2 access key |
| `R2_SECRET_ACCESS_KEY` | R2 secret key |
| `R2_BUCKET_NAME` | R2 bucket name |
| `R2_PUBLIC_URL` | R2 public URL (for signed URLs) |

#### Frontend (.env)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend API URL |

## Database Schema

Key tables:
- `departments` - Academic departments
- `users` - Students, moderators, admins
- `courses` - Courses with normalized codes
- `papers` - Exam papers with file references
- `paper_votes` / `request_votes` - Upvotes
- `paper_requests` - Wanted papers board
- `paper_reports` - Reports (auto-flag at 3)

Triggers:
- Vote counts updated automatically
- Papers auto-flagged at 3 unresolved reports
- Requests marked fulfilled when paper linked

## API Endpoints

### Auth
- `POST /api/auth/register` - Register
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Current user

### Public
- `GET /api/departments` - List departments
- `GET /api/courses` - List courses
- `GET /api/courses/:code` - Course details
- `GET /api/papers` - List papers (with filters)
- `GET /api/papers/:id` - Paper details
- `POST /api/papers/:id/download` - Get download URL
- `GET /api/requests` - List requests
- `GET /api/stats` - Global stats
- `GET /api/leaderboard` - Top contributors

### Authenticated
- `POST /api/papers/upload-url` - Get presigned upload URL
- `POST /api/papers` - Create paper record
- `PUT /api/papers/:id/vote` - Upvote paper
- `DELETE /api/papers/:id/vote` - Remove upvote
- `POST /api/papers/:id/reports` - Report paper
- `DELETE /api/papers/:id` - Delete own paper
- `POST /api/requests` - Create request
- `PUT /api/requests/:id/vote` - Upvote request
- `GET /api/profile` - Current user profile
- `PATCH /api/profile` - Update profile

### Moderator/Admin
- `GET /api/admin/flagged` - Flagged papers
- `PATCH /api/admin/papers/:id` - Moderate paper (publish/remove/unflag)

## Upload Pipeline

1. User selects PDF or images
2. Images merged to A4 PDF client-side (pdf-lib)
3. `POST /api/papers/upload-url` → presigned R2 URL
4. Browser uploads directly to R2
5. `POST /api/papers` with file key + details
6. Server validates: size, PDF header, SHA-256
7. Duplicate check via `file_hash` unique constraint
8. Paper inserted, file moved from `pending/` to permanent location

## Deployment

### Backend (Render)
1. Create new Web Service
2. Connect repository
3. Build: `npm install`
4. Start: `npm start`
5. Add environment variables
6. Set health check path: `/health`

### Frontend (Netlify/Vercel)
1. Connect repository
2. Build command: `npm run build`
3. Output directory: `dist`
4. Add `VITE_API_URL` environment variable
5. Add redirect rule for SPA: `/* /index.html 200`

### Database (Neon)
1. Create project at neon.tech
2. Run `schema.sql` in SQL editor
3. Copy connection string to `DATABASE_URL`

### Storage (Cloudflare R2)
1. Create R2 bucket
2. Generate API token with R2 permissions
3. Set CORS policy for frontend origin:
```json
[
  {
    "AllowedOrigins": ["https://your-frontend.com"],
    "AllowedMethods": ["GET", "PUT", "POST", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3600
  }
]
```

## Testing Checklist

Before launch, test:
- [ ] Browse papers signed out
- [ ] Duplicate upload returns 409
- [ ] Renamed non-PDF rejected
- [ ] Another user's file key returns 403
- [ ] 3 reports from 3 accounts flags paper
- [ ] Student calling admin route returns 403
- [ ] Rate limiting on login/upload

## License

MIT
# Executive Voyager ✈️

A full-stack **Travel Management System** with role-based access, trip booking, waitlisting, and an admin control panel.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js + Express.js (ES Modules) |
| Database | MySQL 2 (stored procedures & views) |
| Auth | JWT + bcryptjs |
| Frontend | Vanilla HTML + Tailwind CSS CDN |

## Features

- **User:** Register/Login, search trips, browse all trips, book seats, join waitlist, view & cancel bookings
- **Admin:** Live trips dashboard, revenue overview, user management, add/delete trips

## Project Structure

```
travel-app/
├── backend/
│   ├── index.js              # Express entry + static frontend serving
│   ├── db.js                 # MySQL2 connection pool
│   ├── .env                  # (not committed — see below)
│   ├── middleware/
│   │   └── authMiddleware.js # JWT protect + adminOnly
│   └── routes/
│       ├── auth.js           # /api/auth/*
│       ├── trips.js          # /api/trips/*
│       ├── bookings.js       # /api/bookings/*
│       └── admin.js          # /api/admin/*
└── frontend/
    ├── index.html            # Login / Register
    ├── search.html           # Trip search
    ├── all_trips.html        # Full itinerary catalog
    ├── bookings.html         # My bookings
    └── admin.html            # Admin dashboard
```

## Getting Started

### 1. Clone the repo
```bash
git clone https://github.com/<your-username>/travel-app.git
cd travel-app
```

### 2. Install dependencies
```bash
cd backend
npm install
```

### 3. Set up environment variables
Create `backend/.env`:
```env
DB_HOST=localhost
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
DB_NAME=travel_db
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d
PORT=5000
```

### 4. Set up the database
Import your MySQL schema (stored procedures, views, tables) into the database specified in `.env`.

### 5. Run the development server
```bash
cd backend
npm run dev
```

Open **http://localhost:5000** in your browser.

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login → JWT |
| GET | `/api/trips/all` | All upcoming trips |
| GET | `/api/trips/search` | Search trips by route + date |
| POST | `/api/bookings/book_multiple` | Book seats |
| POST | `/api/bookings/cancel` | Cancel booking |
| GET | `/api/bookings/my` | My bookings |
| POST | `/api/bookings/waitlist` | Join waitlist |
| GET | `/api/admin/trips` | Admin: all trips + metrics |
| POST | `/api/admin/trip` | Admin: create trip |
| DELETE | `/api/admin/trip/:id` | Admin: delete trip |

## License

MIT

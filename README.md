# FacultyFlow AI

FacultyFlow AI is a timetable intelligence and automated class-reminder platform.

## MVP scope
- Upload an academic timetable workbook (.xlsx)
- Inspect workbook sheets and extract class timetable grids
- Identify class sections, subjects, period times and venues
- Detect ambiguous or malformed timetable cells for administrator review
- Map faculty names to subjects using workbook faculty-incharge data
- Build individual faculty schedules
- Show the next class, class location and countdown
- Schedule 15-minute, 5-minute and class-start reminders
- Prepare browser push notification integration

## Repository layout
- `frontend/`: React + Vite faculty/admin interface
- `backend/`: Express API, Excel analysis and timetable services

## Requirements
- Node.js 20+
- MongoDB Atlas or local MongoDB (optional for local parser/demo mode)

## Development
```bash
npm install
npm run install:all
npm run dev
```

Frontend: http://localhost:5173  
Backend: http://localhost:5001

Copy `backend/.env.example` to `backend/.env` and configure MongoDB and Firebase credentials when needed.

## Important
Excel timetable formats vary. The parser preserves source text and reports uncertain time/faculty mappings rather than silently guessing. An administrator must approve mappings before reminders are activated.

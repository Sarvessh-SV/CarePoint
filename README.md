# CarePoint – Smart Clinic Queue & Patient Flow Management

A modern, real-time patient queue management platform built for clinics. CarePoint helps receptionists efficiently manage patient flow while providing patients with a live, transparent view of their wait.

## Features

- 🏥 **Receptionist Dashboard** – Add patients, call next, manage queue status
- 📺 **Patient Queue View** – Real-time display with estimated wait times
- 🔔 **Voice Announcements** – Web Speech API integration for audio token calls
- 🌍 **Internationalization** – English, Hindi, Tamil, Spanish, Arabic
- 🔒 **Staff Authentication** – PIN-based login for receptionist access
- 📊 **Analytics** – Consultation timer & wait-time tracking

## Getting Started

### Frontend

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Backend

```bash
cd server
npm run dev
```

Backend runs on [http://localhost:4000](http://localhost:4000).

## Stack

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS, Framer Motion, Socket.IO Client
- **Backend**: Express, Socket.IO, Mongoose, MongoDB
- **Icons**: Lucide React
- **i18n**: react-i18next

## Staff Login

Use PIN `1234` to access the Receptionist Dashboard.

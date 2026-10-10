# School ERP — Mobile App (React Native / Expo)

A full React Native port of the `school-erp-web` student/teacher portal. Same
features, same API, same design language — built with Expo + Expo Router so one
codebase ships to both Android and iOS.

## Stack
- Expo (managed) + Expo Router (file-based navigation)
- Redux Toolkit (auth state, persisted via AsyncStorage)
- TanStack Query (data fetching/caching, mirrors the web app)
- Axios (same interceptors + refresh-token flow as web)
- Razorpay via WebView (fees + paid events)

## Features (parity with web)
- School-code login → password **or** OTP (email/mobile), super-OTP for demos
- Forgot / reset password (reset via deep link `schoolerp://reset-password?token=...`)
- Student dashboard: welcome card, today's timetable, attendance summary, quick
  access grid, upcoming assignments, recent notifications
- Teacher dashboard: quick actions
- Weekly timetable (day tabs)
- My attendance (monthly calendar + stats)
- Mark attendance (teacher) with per-student status cycling + bulk actions
- Enter marks (teacher) with live grade calc
- Exam results (student) report card + PDF download
- Fees + Razorpay checkout
- Library (my books + catalog search)
- Transport (student assignment / teacher route list)
- Events (+ paid event registration)
- Assignments (student list / teacher create + delete)
- My classes (teacher workload)
- Notifications (mark-as-read)
- Profile (view / edit / change password / logout)

## Configuration
The API base URL is read from, in order:
1. `EXPO_PUBLIC_API_URL` env var
2. `app.json` > `expo.extra.apiUrl` (defaults to `http://10.0.2.2:7002`,
   which is `localhost:7002` as seen from the Android emulator)

For a physical device, set it to your machine's LAN IP, e.g.:
```
EXPO_PUBLIC_API_URL=http://192.168.1.50:7002
```

## Run
```bash
npm install
npm run android   # or: npm run ios / npm start
```

Make sure the NestJS API (`school-erp-api`, port 7002) is running.

## Demo logins
School code `DAV123`:
- Teacher: `sandeep@gmail.com` / `Password@123`
- Student: `sachin@gmail.com` / `Password@123`
- OTP: use super-OTP `123456`

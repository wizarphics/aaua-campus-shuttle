# Phase 4, Module 4 — Live Tracking & Shuttle Matching

This is the module where Objectives 2 and 3 become real: live shuttle
position, and the matching engine that pairs a student with the fastest
shuttle to their destination (Addendum 2).

## Setup
1. **Stop coordinates are now pinned.** `backend/scripts/seed-stop-coordinates.ps1`
   writes approximate campus lat/lng values to every stop in RTDB (Main Gate →
   Senate spine, plus the Sports Complex branch). Run it with
   `FIREBASE_ADMIN_EMAIL` / `FIREBASE_ADMIN_PASSWORD` set. The values are real
   coordinates but not surveyed pins — refine them in Admin → Routes if you
   have exact locations.
2. **Both native apps render Google Maps through the Maps JavaScript API in a
   `react-native-webview`.** `components/LiveMap.tsx` loads the same Google
   map used by the admin Map test page, so the on-campus detail is unchanged
   while the Android Maps SDK, Play Services, SHA-1 fingerprints and package
   restrictions are no longer required for map tiles. The key
   `AIzaSyBURA5RxjaUWVm5sLrmUubZzTv9vwmUsNg` remains in `app.json` and the
   generated AndroidManifest of each app for backwards compatibility, but
   WebView is the active renderer. The screens keep their existing
   `Marker`/`Polyline` children; `LiveMap.tsx` reads their props and draws
   them on the web map. The admin diagnostic is available at
   `https://admin-dashboard-phi-seven-74.vercel.app/map-test`.
3. **Driver location permission** is configured in `driver-app/app.json`.
4. Optional: set `settings/app/avgMinutesPerStop` in RTDB (e.g. `2.5`) to tune
   ETA. Defaults to 2.5 if unset.

## What's new
- **Driver app** — Dashboard (online/offline) and Trip tab with a **live map**:
  own position, full route polyline, Start/End trip, seat stepper, and live
  location broadcasting while the trip is active.
- **Admin dashboard** — per-stop coordinate editor on the Routes page.
- **Student app** — From/To stop pickers, Results ranks live shuttles by ETA
  and shows *why* nothing matched (routes/shuttles/running counts), and Track
  shows a live map with the shuttle marker, full route polyline, a highlighted
  line from the shuttle to the student's destination, pick-up/destination
  markers, seat count, and nearest stop.
- **Matching** folds known stop-name aliases, tolerates reversed stop pairs,
  and keeps shuttles that have already passed the origin by giving them a
  "next loop" ETA instead of dropping them.

## End-to-end test
1. **Driver app**: go online → Start trip. Grant location permission when
   asked.
2. **Student app**: Dashboard → pick a From/To pair that's on that driver's
   route → Find my shuttle → the matched shuttle should appear in Results →
   tap it → Track shows the live map, updating as the driver moves.
3. Adjust seats in the **Driver app**'s Trip screen → confirm the count
   updates live in the **Student app**'s Track screen.
4. End the trip in the Driver app → the Student app's Track screen should
   reflect "Trip ended" and the shuttle disappears from future match results.

## Known limitations (by design, for a project this scope)
- **ETA is stop-count based**, not real driving time (Google Directions API is
  a documented future upgrade).
- **Next-loop ETAs assume a uniform loop** rather than a real timetable.
- **Stop coordinates are seeded approximations**, not surveyed/click-to-pin
  locations. They make the map and matching work end-to-end; refine them in
  Admin → Routes for production accuracy.
- **Driver GPS broadcast is foreground-only** while the Trip tab is mounted;
  background tracking would need a foreground service and Android 14
  permissions.

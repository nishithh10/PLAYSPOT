# PLAYSPOT user booking pages

These files are designed to sit in the same project root as the supplied backend ZIP. Keep the existing `js/` folder unchanged.

## Added files
- `booking.html` — user-facing facility booking page.
- `booking-ui.js` — page controller; imports the existing `createBooking()` and `getActiveFacilities()` functions.
- `my-bookings.html` — user's booking history.
- `my-bookings.js` — page controller; imports existing `getMyBookings()` and `cancelBooking()` functions.
- `booking-style.css` — shared styling for both pages.

## Run locally
Serve the folder using VS Code Live Server or another local HTTP server. Do not open HTML files directly with `file://`, because Firebase ES modules require an HTTP origin.

## Homepage integration
When rendering each facility card, link its Book Now button to:
`booking.html?facilityId=FIRESTORE_FACILITY_DOCUMENT_ID`

The booking page also accepts `?facility=Exact%20Facility%20Name` as a fallback.

## Existing backend behavior preserved
The supplied `js/booking.js` is the booking service and remains unchanged. It accepts bookings from 06:00 onward, in 1–3 hour durations, and writes a `pending` booking plus slot reservation documents in a Firestore transaction. Cancellation updates the status to `cancelled` and releases reserved slots.

## Important integration checks
1. Keep `js/firebase.js`, `js/auth.js`, `js/facilities.js`, and `js/booking.js` at their existing paths.
2. Ensure Firebase Authentication authorized domains include the host used for testing (for example `localhost`).
3. Ensure Firestore security rules allow an authenticated user to create/read their own booking and slot reservations, and prevent users from reading or cancelling other users' bookings.
4. `login.html` in the provided ZIP currently does not process the `redirect` query parameter after successful login. The user can navigate back to the booking page manually after signing in unless your teammate adds redirect handling.
5. The existing booking service saves new bookings with status `pending`; the page displays that status and does not falsely label it confirmed.

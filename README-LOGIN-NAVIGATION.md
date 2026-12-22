# PLAYSPOT Login Navigation Update

This update improves the login/register screen and prevents users from being stranded after signing in.

## What changed
- Restyled `login.html` to match the PLAYSPOT dark-green/lime visual theme.
- After a successful login or registration, Firebase auth state reveals navigation actions:
  - Book a ground (`booking.html`)
  - View my bookings (`my-bookings.html`)
  - My account (`account.html`)
- The login/register forms are hidden while the user is signed in.
- Logout remains available; signing out restores the forms.

## Integration
Replace `login.html` and `js/auth.js` in your existing project with the versions in this folder. Keep your existing `js/firebase.js` and other backend files. The relative folder structure must remain the same.

Run the site through Live Server (not by opening the HTML file directly).

PLAYSPOT account/logout update

Files added/updated:
- account.html + account.js: styled profile page using existing js/profile.js functions.
- booking.html and my-bookings.html: shared header now includes a Log out button for signed-in users.
- booking-ui.js and my-bookings.js: wire the logout button to Firebase signOut and link Account to account.html.
- booking-style.css: shared account-page and logout styling.
- js/: backend Firebase/auth/booking/facility/profile modules copied from the supplied backend ZIP.

Run with VS Code Live Server. Open login.html first, sign in, then test Account and Log out.
Do not publish private service-account credentials. The Firebase web config included here is the existing client config from the supplied project.

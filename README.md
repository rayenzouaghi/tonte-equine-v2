# Tonte équine (front end)

Keep all files in one folder and open `index.html`. There is no build step.

| File | What it holds |
|---|---|
| `index.html` | Page shell |
| `style.css` | Design |
| `auth.js` | Intro, sign up, log in |
| `app.js` | Booking, loyalty card, horses, barber board |
| `api.js` | **Backend goes here** |
| `rules.js` | Prices, packages, hours, discounts |
| `i18n.js` | Arabic and French texts |
| `horse.js`, `icons.js` | Drawings and icons |

## Connecting your backend

Replace the body of each function in `api.js`. Keep the inputs, outputs and error codes.

| Function | Suggested route | Error codes |
|---|---|---|
| `signup({name,phone,password,ref})` | `POST /auth/signup` | `phoneTaken`, `badRef` |
| `login({phone,password})` | `POST /auth/login` | `badLogin` |
| `logout()` | `POST /auth/logout` | |
| `load()` returns `null` when signed out | `GET /me/data` | |
| `addHorse(horse)` returns the horse | `POST /horses` | |
| `setHorsePhoto(id,dataUrl)` | `PUT /horses/:id/photo` | |
| `book({horses,pkg,parts,sketch,mane,visit,date,h})` returns `{made,skipped}` | `POST /bookings` | `slotTaken` |
| `cancel(id)` | `POST /bookings/:id/cancel` | |
| `joinWaitlist({date,h})` | `POST /waitlist` | `waitDup` |
| `attend(id)` (barber) | `POST /bookings/:id/attend` | |
| `setBookingPhoto(id,kind,dataUrl)` (barber) | `PUT /bookings/:id/photo` | |

Any function may throw `auth` (session expired). The app then shows the log in page.

## The server must handle

- Password hashing (bcrypt or argon2). The hashing in `api.js` is only a stand-in.
- Sessions in an HttpOnly cookie.
- Roles: only the barber may call `attend` and `setBookingPhoto`.
- Ownership: a client only reads and changes their own horses and bookings.
- Prices and loyalty stamps computed on the server.
- One booking per time slot, even when two people confirm at once.
- Limits on repeated login attempts, and SMS verification of phone numbers if wanted.

## Test barber account

Phone `99999999`, password `barber123`. It is written in `api.js`; delete it before going live.

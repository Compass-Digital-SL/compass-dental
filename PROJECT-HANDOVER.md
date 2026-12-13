# Handover: Cusp & Canal

This is a concept. Before it is used for a real clinic, replace the following.

## Replace before a real launch

- **Name and logo.** "Cusp & Canal" is a made-up concept name.
- **Photos.** Every photo is a free Unsplash stock photo, hotlinked from Unsplash, and none shows a real clinic.
  Swap in the clinic's own photos (rooms, team, equipment) and host them in `assets/img/`.
- **Contacts.** `CONFIG` in `script.js` holds Compass Digital's own WhatsApp, email and city. Put the clinic's
  details there; empty values show "to be added" instead of a guess.
- **Opening hours and time slots.** The hours (Mon to Fri 9:00 to 17:30, Sat 9:00 to 13:00, Sundays closed) and
  the 30-minute slots are samples, marked on the page. Change `HOURS` and `LUNCH` in `script.js` and the note in
  `index.html`.
- **Care lists.** Each layer's list of care is general sample text marked as a sample. A dentist must review every
  line before launch. The page makes no claims about results, prices or qualifications, and none should be added
  without the clinic's own proof.
- **Domain.** Canonical, Open Graph, robots and sitemap use `https://compass-dental.vercel.app/`.

## How booking works

The planner sends nothing. It builds a request and opens WhatsApp or email with the text filled in; the visitor
sends it themselves. No payment, no stored data.

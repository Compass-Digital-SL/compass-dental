# compass-dental · Cusp & Canal

A Compass Digital concept landing page for a dental clinic in Colombo. Static HTML, CSS and JavaScript,
with a three.js tooth bundled into one file. Live at https://compass-dental.vercel.app/

## Run it

Any static server works, for example:

```sh
npx serve .
```

## Test

```sh
npm test
```

## Rebuild the 3D bundle

`assets/js/tooth3d.bundle.js` is committed, so the site needs no build. After changing `src/tooth3d.js`:

```sh
npm install
npm run build:3d
```

## Files

- `index.html`, `style.css`, `script.js`: the page. Contacts live in `CONFIG` at the top of `script.js`.
- `src/tooth3d.js`: the procedural molar (source of the bundle).
- `assets/`: fonts, vendored GSAP, the bundle, favicon and share image.
- `DESIGN.md`: the design lane and how the 3D works. `PROJECT-HANDOVER.md`: what to replace for a real clinic.
- `CREDITS.md`: photos and libraries with their licences.

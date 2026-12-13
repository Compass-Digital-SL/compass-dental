# Cusp & Canal: design notes

A concept landing page for a dental clinic in Colombo, made by Compass Digital as a showcase.
The page reads one molar the way a scan reads it: top to bottom, layer by layer.

## Lane (kept apart from every other Compass Digital page)

| | |
|---|---|
| Display font | Unbounded 500/600 (self-hosted) |
| Body font | Geologica 400/500 (self-hosted) |
| Ground | cold ice white `#EEF3F6`, raised `#F9FBFD`, sunk `#E2EAF0` |
| Accent | electric blue `#2450FF` |
| Ink | deep navy `#0B1633` |
| Story | a cross-section scan: enamel, dentine, pulp, root and bone |
| Nav | a thin top progress line with a tick label for each chapter |
| Form | calendar first: month grid, then time slots, then details, then a request slip |

## The 3D

`src/tooth3d.js` builds one molar with three.js, entirely from code (no model files):

- Lathe geometry for the enamel crown (cusps and a central fossa pushed into it), the dentine, the pulp chamber,
  two canals, two roots, the gum ring and an implant post.
- Two clipping planes cut the front half and everything above the scan line away. Unlit back-face "cap" meshes
  make the cut faces read as solid colour, so the tooth looks sliced rather than hollow.
- An additive fresnel "ghost" keeps the cut-away part faintly visible; a shader plane draws the scan sheet.
- Before/after toggles per layer: tartar and stains on the enamel, decay then a filling in the dentine,
  an inflamed pulp then a sealed canal, natural roots then an implant.
- It renders only when something changes (scroll, pointer, toggles), not on a loop.

The page scroll drives one fixed canvas through key states (`STATES` in `script.js`): the scan line drops
through each layer while the camera follows and the active layer glows blue.

When WebGL is missing, the visitor prefers reduced motion, or the device is a small low-power phone, the page
shows an inline SVG drawing of the same tooth whose layers and toggles follow the same state through CSS.

## Motion

- Hero copy rises in (GSAP).
- Each chapter's photos open with a scan-line wipe as they cross the screen (ScrollTrigger sets `--p`).
- The clinic gallery is a light box of "films": they tilt up flat as you arrive, then a scan bar sweeps across
  and turns each from an X-ray look into colour.
- Reduced motion turns every one of these off.

## Booking

Nothing is booked or sent by the site. The planner builds a short request and opens WhatsApp or email
with it filled in, addressed to Compass Digital (the contacts in `CONFIG` at the top of `script.js`).

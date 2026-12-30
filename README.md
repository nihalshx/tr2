# Kyma Travel

A seven-page showcase site for a travel agency, built with Vite and GSAP.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home: film hero, pinned horizontal destinations rail, experiences list, expanding film, testimonials |
| `destinations.html` | All destinations with an animated region filter |
| `santorini.html` | Destination detail: day-by-day itinerary, stays, price |
| `experiences.html` | Experiences |
| `journal.html` | Journal |
| `about.html` | About |
| `plan.html` | Four-step trip request form |

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
```

## How it's put together

- `partials/` holds the shared head, header and footer. `vite.config.js` inlines them wherever a page has `<!--@name-->`.
- `src/main.js` holds every animation: GSAP ScrollTrigger, SplitText, Flip, Draggable, plus Lenis for smooth scrolling.
- `src/styles.css` holds all styles. The breakpoint between phone and desktop layouts is `52rem`.
- `public/media/` holds the images (WebP) and two looping MP4 films.
- Motion is switched off for visitors who ask their device to reduce motion.

The trip form and newsletter signup show a confirmation but do not send anything yet. Connect them to an email or CRM service before going live.

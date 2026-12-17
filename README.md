# A Little Universe for Malak

A mobile-first birthday microsite built with React, Vite and Three.js. The portrait particles are generated locally from `public/malak.jpg` in the browser.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Customize

- Replace `public/malak.jpg` with a photo you have permission to use. Keep the filename `malak.jpg`.
- Edit the birthday copy and letter in `src/App.jsx`.
- Adjust particle count, point colors and animation in `src/ParticlePortrait.jsx`.

## Build

```bash
npm run build
npm run preview
```

Deploy the project folder to Netlify or Vercel. No API key is needed.

# MedTrack — Family Medication Portal

A dark-mode medication and symptom tracker with a timeline graph. Families can record a patient's medications and the symptoms they notice.

## Features
- Timeline showing medication start dates and symptom events
- Optional FDA label lookup for US drug labels
- Side-effect overlap warning based on listed side effects only
- Entries saved in the browser (`localStorage` key `medtrack`)
- Print / PDF export of the timeline and recent observations
- Dark mode

## Privacy
- Entries are saved only in this browser. They are not stored on a server.
- Medication names typed into the FDA lookup are sent to the public openFDA API.
- Only a first name is stored for the patient.
- Clearing this browser's site data will remove saved entries.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

```bash
npm run build
npm run preview
```

## Deploy

This is a static Vite app. Import the GitHub repo in Vercel and deploy. No Redis, KV, or environment variables are required.

Live example: https://med-tracker-psi-one.vercel.app/

If you previously used a shared Upstash/Redis store, that database is no longer read by the app.

## Project structure

```
medtrack/
├── src/
│   ├── components/     # Timeline, modals, tables
│   ├── lib/            # Browser storage, FDA lookup, graph layout
│   ├── App.jsx
│   └── main.jsx
├── vercel.json
├── vite.config.js
└── package.json
```

# MedTrack

MedTrack helps a family keep one timeline of a person's medications and the symptoms they notice. The dashboard shows when each medication started and when symptoms were logged, so you can talk about what happened around the same time. It records observations for you to review with a clinician.

![Medication timeline for the fictional Rosa demo](docs/timeline.png)

Live app: [https://medtrack-theta.vercel.app/](https://medtrack-theta.vercel.app/)

If this browser already has saved entries, use **Reset demo** to load the fictional Rosa data.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

```bash
npm test
npm run build
npm run preview
```

This is a static Vite app. Import the GitHub repo in Vercel and deploy. No Redis, KV, or environment variables are required.

## Privacy

- Entries are saved only in this browser (`localStorage` key `medtrack`). They are not stored on a server.
- Medication names typed into the FDA lookup are sent to the public openFDA API.
- Only a first name is stored for the patient.
- Clearing this browser's site data will remove saved entries.

## Demo data

On a first visit, with nothing saved yet, the app loads fictional demo data for Rosa: five medications and five symptoms, with dates counted back from today. Saved entries, including an empty list, are left as they are. **Reset demo** asks for confirmation, then replaces whatever is saved in this browser with the Rosa data.

## FDA lookup matching

Lookup is optional. Type a brand or generic name, then tap **FDA lookup**.

1. The typed name is split on `/`, so `Benicar / Olmesartan` is searched as Benicar and Olmesartan. A filled Generic name field is searched too.
2. Each name is sent to `https://api.fda.gov/drug/label.json` using only `openfda.brand_name` and `openfda.generic_name`.
3. A result is kept only if a searched name matches a brand or generic name as whole words, ignoring case. Olmesartan matches `OLMESARTAN MEDOXOMIL`.
4. Single-ingredient products rank above combinations, so Benicar ranks above Benicar HCT.
5. If the brand and generic names point to different drugs, the app does not choose. It shows both.
6. The match is shown first: brand name, generic name, drug class when the label provides it, and the start of the indication. No form field changes until you confirm.
7. Drug class comes only from `openfda.pharm_class_epc` on that label, or from another single-ingredient label for the same drug. If none have a class, the Class line is hidden. The app does not guess a class.
8. Indication text is shown with the leading `INDICATIONS AND USAGE` heading and numeric section references such as `( 1.1 )` removed. Remaining wording stays as on the label.
9. Side-effect suggestions come from a fixed list of plain-language terms found in the adverse-reactions text. Existing side effects are kept.

If there is no clear match, or the lookup is unavailable, the form is left unchanged.

## Known limits

- MedTrack does not check for drug interactions.
- MedTrack is not medical advice. Timing alone does not prove that a medication caused a symptom.
- FDA lookup uses United States drug labels only.
- Data stays in this browser. It is not shared across devices, and it is not a medical record.

## Print / PDF

On the dashboard, **Print / PDF** opens the browser print dialog. Choose Save as PDF to keep a copy. The printout includes the timeline, recent observations, the demo label when the Rosa data is loaded, and the safety note.

# JobPilot

JobPilot is a mobile-first workspace for finding internships and preparing applications. It uses résumé keyword overlap to rank listings from supported employers and shows the evidence behind each match.

- Refresh employer feeds or import a posting manually.
- Save roles and prepare role-specific application drafts.
- Use **Answer Once** to reuse reviewed screening answers.
- Track applications and export follow-up reminders to your calendar.

## Run locally

```sh
npm install
python3 -m http.server 8080
```

Open [localhost:8080](http://localhost:8080), then visit **Profile** to load a résumé. The install step copies PDF.js into the static app for PDF import. The app stores imported résumés, drafts, and saved answers in the browser.

Application submission and verification happen on the employer’s website.

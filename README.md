# PeopleDesk | Employee Management System

An open-source static, browser-only employee management demo. A fictional workforce is included to explore team assignments, attendance status, leave decisions and dashboard counts. No account, database or server needed.

## Run

Open `index.html` in a browser, or serve the directory locally:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Use the directory filters, add or edit a fictional employee, create teams, update attendance, submit a leave request, and approve or decline it. The overview updates with the changes. Reset demo restores the original data (with confirmation). Duplicate department names, invalid leave dates, overlapping active requests and deleting occupied departments are rejected.

## Technical overview

- `index.html`: semantic HTML sections, labeled forms and native dialogs.
- `style.css`: responsive layout and accessible focus states; no external dependencies.
- `model.js`: pure state operations, validations, metrics and storage.
- `app.js`: DOM UI, in-browser persistence and interactions.
- `tests.test.js`: built-in Node test runner regressions.

```bash
node --test tests.test.js
```

For GitHub Pages, open repository **Settings → Pages**, select **Deploy from a branch**, choose **main / (root)** and save; the static content runs without installation.

## Demo boundaries

All initial employee names and IDs are fictional. Use fictional records only. LocalStorage is browser-local; it is not encrypted, shared, authenticated, synchronized or a production-grade HR system. Attendance is a current manually selected status, not historical attendance, and leave dates are inclusive calendar days. No payroll, sensitive health particulars or real employee data should be entered. There is no backend or authorization; all visitors control their own demo state.

## Contributing

Forks welcome. Please use GitHub Discussions for feedback and feature ideas; use Issues for specific reproducible bugs. Potential directions for discussion:

- keyboard and screen-reader usability testing
- CSV export of the fictional records
- optional date-based attendance history
- leave-calendar visualizations
- localization or RTL language support

These are roadmap suggestions, not seeded issues or commitments. See [CONTRIBUTING](CONTRIBUTING.md), [CODE_OF_CONDUCT](CODE_OF_CONDUCT.md), [SECURITY](SECURITY.md) and [LICENSE](LICENSE).

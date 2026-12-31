# PeopleDesk | Employee Management System

![PeopleDesk logo](logo.svg)

An open-source static, browser-only employee management demo. A sample workforce is included to explore team assignments, attendance status, leave decisions and dashboard counts. Public sample workspace access is included; no database or server needed.

## Run

Open `index.html` in a browser, or serve the directory locally:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Ten working workflows

The dashboard contains ten numbered shortcuts, with controls grouped into their respective sections.

1. Add a sample employee with an automatically generated ID.
2. Search, filter and edit directory records.
3. Create teams.
4. Rename teams (updates current assignments) or remove empty teams.
5. Update the manual current attendance status per employee.
6. Record or update a status for a particular employee and calendar date.
7. Browse dated attendance records by employee or date, and export matching rows as CSV.
8. Submit a sample leave request with inclusive start/end dates.
9. Filter leave by status and approve or decline pending requests.
10. Select a date in the team capacity report; export team headcount, dated attendance and approved-leave counts as CSV.

Supporting features include live metrics, a snapshot chart, local persistence and confirmation before reset or removal of an empty team. Duplicate department names, invalid attendance and leave dates, overlapping active requests and deleting occupied departments are rejected. Dated attendance uses a single record per employee/date; another submission updates that record. Older v1 local data is migrated additively (no new historical records invented), and reset restores the included sample.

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

All initial employee names and IDs are sample records. Use sample records only. LocalStorage is browser-local; it is not encrypted, shared, authenticated, synchronized or a production-grade HR system. The current attendance snapshot is manually selected and independent of dated attendance history. The capacity report uses current team assignments, not historical roster snapshots, and approved leave is a separate overlapping indicator. Leave dates are inclusive calendar days; no workday, holiday or payroll calculations are included. No payroll, sensitive health particulars or real employee data should be entered. There is no backend or authorization; all visitors control their own demo state.

## Contributing

Forks welcome. Please use GitHub Discussions for feedback and feature ideas; use Issues for specific reproducible bugs. Potential directions for discussion:

- keyboard and screen-reader usability testing
- import and preview of sample CSV records
- optional historical department assignment snapshots
- leave-calendar visualizations
- localization or RTL language support

These are roadmap suggestions, not seeded issues or commitments. See [CONTRIBUTING](CONTRIBUTING.md), [CODE_OF_CONDUCT](CODE_OF_CONDUCT.md), [SECURITY](SECURITY.md) and [LICENSE](LICENSE).


## First-visit walkthrough and feature guide

The first visit opens an interactive step-by-step guide. Choose Next or Back, skip/close at any time, or open the feature described in the current step. The **Explore guide** button lets you reopen it. Completion stays in your browser; clearing browser storage may show it again. The guide does not edit or submit records.

### Welcome to PeopleDesk
Explore employee administration using sample records. Changes stay in this browser. Never enter real HR or personal information; Public access is not secure authentication; no server or payroll processing is included.

### Read your workforce overview
See employee, team, attendance and pending-leave totals. Ten core workflow shortcuts lead to working tools.

### Manage employees and teams
Add an employee sample, search the directory, edit role or team, and set manual attendance. Create, rename or remove empty teams; linked records are protected.

### Record dated attendance
Record one entry per employee and date. A repeat updates that date; the manual snapshot stays independent. Filter and export attendance history as CSV.

### Review leave requests
Submit a sample inclusive date-range request, then approve or decline it. These actions are only local workflow demonstrations.

### Report capacity and reset
Pick a report date and export team headcount, attendance and approved-leave overlaps. Reset records restores the supplied dataset after confirmation.


## Welcome and live visual insights

The original local SVG hero illustration represents the PeopleDesk workflow category. Live visual insights derive from current sample app state instead of promotional or fabricated metrics. Share ideas and feedback through [GitHub Discussions](https://github.com/Vikram-Pagadala/employee-management-system/discussions); report reproducible bugs in GitHub Issues.


## Workspace access and scheduling

Open the site and sign in with the public credentials shown on its entrance screen: `admin@peopledesk.com` / `Admin#9999`. On the entrance screen, select **Fill account details** in the Shared sample account card, then select **Open sample workspace →**. You can also type the shown credentials yourself. This is a browser-local sample-access flow, not genuine authentication or authorization; all source and sample data are public. Do not reuse this password or enter personal, confidential or production records.

Use the appointment panel to choose a service, location, date and free half-hour slot, then schedule or cancel it. Appointment changes stay in this browser. The selectable map is illustrative, with no real addresses or external service requests. Dashboard values remain derived from sample data, not invented operational figures.

## Communication drafts / WhatsApp

Choose **WhatsApp drafts** near the top of the local workspace. The page suggests a generic message purpose based on the current workflow. Select a template, review, then choose **Open WhatsApp** to open the unedited template in WhatsApp and select a recipient yourself. Edit and copy a draft locally; edited drafts never enter the WhatsApp URL. No recipient is preset. Messages are not sent automatically, no API or webhook is used, and no record is accessed by the draft feature. Never enter personal, medical, employee, student, financial, account, or other sensitive information. The chosen fixed template is handed to WhatsApp only on your explicit click.

## Staff & payroll

Open the sample workspace and choose **Staff & payroll** near the top of the workspace.

1. **Employees:** add or edit sample staff labels, roles, and hourly rates (integer paise).
2. **Leave:** request inclusive dates, then approve or decline. Resolve conflicting shifts before approval.
3. **Shifts:** select an employee, date and same-day start/end; overlapping shifts and approved leave are rejected.
4. **Payroll:** choose a date range and calculate illustrative gross pay from scheduled minutes and the current sample hourly rate, rounded per employee. This is not attendance verification, statutory payroll, a payslip, a shared HR database, or an actual payment.

The workforce area is browser-local and separate from other record models, including existing staff or payroll records. Use fictional labels and amounts; do not enter real employee information. Reset only workforce sample records from the staff workspace. For a dedicated payroll workflow, explore [PayLedger](https://vikram-pagadala.github.io/payroll-management-system/). Send feature ideas through this project's GitHub Discussions.


## Interaction and accessibility

Short press feedback, disclosure transitions and success/error feedback use one motion language in light and dark mode. Successful record changes use a small check reveal; informational and failed actions remain distinct. Reduced-motion preferences disable these effects. Native scrolling and keyboard workflows are preserved. No new library or backend is required.


## Reports & exports
Open Reports and find **Reports & exports**. Choose Report type, Status, and From/To dates where the records contain dates; date-less reports display an explanation instead. **Reset filters** restores all matching rows, **Export filtered CSV** downloads only the displayed report rows (spreadsheet-safe text, explicit currency units where applicable), and **Print / Save as PDF** opens the browser print dialog for the selected report, not the workspace. Reports read current browser-local sample data without changing records.

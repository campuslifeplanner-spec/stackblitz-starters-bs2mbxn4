# Campus Life Planner

A responsive, English-language planner for iPad, desktop, and mobile.

## What's included
- Emily's dashboard and combined Master Calendar for academic and Kappa Alpha Theta items.
- University Hub: classes, class-specific schedules, assignments, exams, projects, notes, deadlines, grades, goals, study sessions, and professor meetings.
- Kappa Alpha Theta workspace with Events, Marketing Projects, Social Media Calendar, Content Ideas, Photos & Promotional Materials, Meetings & Deadlines, Marketing Task Checklist, and a dedicated Theta Calendar.
- Dedicated Theta Calendar shows only Kappa Alpha Theta items; the Master Calendar combines academic and Theta items.
- Media library supports local photo/video/document uploads, external gallery links (including Google Drive), default collections, and custom albums.
- Manual item entry, editing, deletion, class management, and JSON data backup/restore.
- Purple right-aligned Add section, Remove section, and Print toolbar in University Hub and Kappa Alpha Theta. Section removal hides a section without deleting its saved content; adding the same name restores it.
- Custom sections in both workspaces, with Add item support; individual planner items have Edit and Delete actions.
- Responsive layout, transparent Theta logo, and installable PWA shell.

## Deploy / preview
1. Extract this ZIP.
2. Preview locally or import the files into the existing Bolt/StackBlitz project.
3. Do not replace the published Netlify site until the updated build has been reviewed and tested.

**Important:** Deploying this package to the existing Netlify site replaces the current published version. Keep the current published site intact until you are ready.

## Data storage and privacy notes
- Planner records are saved locally and, after Google Drive is connected, are checked and merged with the planner JSON in the app's Google Drive folder when the app opens and when Sync now is used.
- Uploaded media files are saved in this browser's IndexedDB and uploaded to the app's Google Drive folder after connection. On another device, media is retrieved from Drive on demand.
- The merge preserves records found on either device. Deletions are not yet synchronized as deletion markers, so a deleted item may reappear if it remains in the cloud copy or on another device. Conflicting edits to the same record ID currently prefer the local device.
- Before updating an existing cloud planner JSON, the app creates a dated copy in the same Drive folder and keeps up to three local snapshots. The JSON backup download still does not contain media bytes.
- External gallery links are stored with planner records; anyone opening them must have the appropriate permissions at the linked service.
- Google Drive authorization uses a Netlify server-side OAuth flow. The refresh token is encrypted and stored in a private Netlify Blobs store; the browser receives only short-lived access tokens and a signed session cookie. A staging deployment and end-to-end test are required before production use.


## Latest usability update
- Added Delete directly to the calendar item edit dialog, with confirmation.
- Section removal now uses an X beside each section; saved content is preserved.
- Albums now have purple New album and Remove section controls; removing an album hides it while keeping its media, and recreating the same name restores it.

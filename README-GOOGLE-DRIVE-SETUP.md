# Campus Life Planner — Google Drive persistent authorization (staged update)

This update changes Google Drive authorization from the browser-only Google Identity Services token flow to a Netlify server-side OAuth authorization-code flow. The Google refresh token is encrypted with AES-256-GCM and stored in a private Netlify Blobs store. The browser receives only short-lived access tokens and a signed, HttpOnly session cookie. This staged version also adds a cautious two-way record merge: it checks the Drive JSON when the app opens and when Sync now is used, merges records by ID, and uploads the merged result. Before updating an existing cloud JSON file, it creates a dated copy in the same Drive folder and stores a local snapshot in browser storage.

## Important safety notes

- This package is a **staging update**, not a live deployment. Do not replace the production Netlify site until the staging build and Google OAuth callback have been tested.
- The app data model and existing localStorage/IndexedDB keys are preserved. No planner records, media, or Drive files are deleted by these changes.
- The first successful connection no longer asks whether to overwrite the cloud copy. If both this device and Drive contain data, it merges records by ID, prefers this device for conflicting records with the same ID, and creates a dated cloud backup before writing the merged JSON. It also keeps up to three local pre-sync snapshots.
- On later app openings, the signed browser session is used to obtain a fresh access token without showing the Google consent screen. The app checks Drive and merges records on opening; local edits sync automatically while the session is valid. **Sync now** performs the same pull/merge/push process.
- Google can revoke refresh tokens or require reauthorization under its policies. The current Google Cloud project was previously configured as External / Testing; Google says refresh tokens for External apps in Testing expire after 7 days when Drive scopes are requested. This backend does not remove that Google-side limit. We must review the OAuth publishing status before expecting long-lived access; do not switch it to Production until Google’s requirements are understood.
- Only the approved account in `GOOGLE_ALLOWED_EMAIL` is accepted. Set it to `campuslifeplanner@gmail.com`.
- The OAuth scope remains `drive.file` plus `openid email` solely to verify the approved Google account. No broad Drive scope is requested.

## Files added

- `netlify/functions/google-auth-start.mjs` — starts the OAuth authorization-code flow.
- `netlify/functions/google-auth-callback.mjs` — validates state and account identity, exchanges the code, encrypts and stores the refresh token, and sets a signed session cookie.
- `netlify/functions/google-drive-token.mjs` — refreshes an access token for an authenticated browser session.
- `netlify/functions/google-auth-logout.mjs` — clears the current browser session cookie (does not delete cloud files or revoke Google's grant).
- `netlify/functions/_google-auth.mjs` — shared signing, encryption, cookie, and Blobs helpers.
- `netlify.toml` — configures Netlify Functions and Node 22.12 or newer.

## Netlify environment variables

Add these in the **staging Netlify site's** environment variables / Keys and secrets. Never put their values in frontend files or send them in chat.

| Variable | Value |
|---|---|
| `GOOGLE_CLIENT_ID` | Existing OAuth client ID for Campus Life Planner |
| `GOOGLE_CLIENT_SECRET` | Client secret from the same Google OAuth Web application |
| `GOOGLE_REDIRECT_URI` | `https://YOUR-STAGING-SITE/.netlify/functions/google-auth-callback` |
| `GOOGLE_ALLOWED_EMAIL` | `campuslifeplanner@gmail.com` |
| `CLP_SESSION_SECRET` | A new random secret of at least 32 random bytes, encoded as hex or text (keep it private) |
| `CLP_TOKEN_ENCRYPTION_KEY` | A new random 32-byte key encoded as Base64 |

Generate values locally in PowerShell 7 without sharing them (uses a cryptographic random generator):

```powershell
# CLP_TOKEN_ENCRYPTION_KEY: 32 random bytes encoded as Base64
$bytes = [byte[]]::new(32)
[Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
[Convert]::ToBase64String($bytes)

# CLP_SESSION_SECRET: 32 random bytes encoded as hexadecimal text
$bytes = [byte[]]::new(32)
[Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
-join ($bytes | ForEach-Object { $_.ToString('x2') })
```

Keep the encryption key stable. If it is lost or changed, the stored refresh token cannot be decrypted and Emily will need to authorize Google Drive again.

## Google Cloud Console

In the same OAuth client, add the exact staging callback URL to **Authorized redirect URIs**:

`https://YOUR-STAGING-SITE/.netlify/functions/google-auth-callback`

The existing JavaScript origin is not a substitute for this redirect URI. Keep the existing production origin and redirect configuration until the staging test is complete. Do not change the OAuth app from Testing to Production as part of this code update without first reviewing Google's verification/publishing requirements.

## Build and test checklist

1. Import this package into a separate StackBlitz Fork / separate staging Netlify site.
2. Configure the six environment variables above in the staging site.
3. Ensure Netlify Blobs is available to Functions on the plan/site.
4. Add the exact staging callback URI in Google Cloud Console.
5. Deploy only to staging and test the callback using `campuslifeplanner@gmail.com`.
6. Confirm a valid session survives a page reload and that the token endpoint returns a short-lived access token, never a refresh token.
7. Create a harmless test class and confirm it syncs to the existing test Drive folder. Confirm no existing cloud JSON is overwritten without an explicit choice.
8. Test logout, reauthorization, and a revoked/invalid refresh token.
9. Only after all tests pass, consider a production deployment with explicit owner approval.

## Local checks

`npm run build` checks JavaScript syntax. A successful local syntax check does not prove that Netlify Blobs, environment variables, Google OAuth settings, or the live callback work; those require a staging deployment.

## Sync behavior and limitations

- Records in `classes`, `items`, `theta`, `ideas`, `notes`, and `media` are merged by `id`; local entries win if both devices changed the same ID. Arrays of section and album names are unioned.
- This merge is deliberately non-destructive for records that exist on only one device. As a result, deletions are not propagated as deletion markers; an item deleted on one device may reappear if it still exists in the cloud copy or another device. A future version should add explicit deletion tombstones/conflict resolution before treating deletes as synchronized.
- Uploaded media bytes remain in Drive and are downloaded on demand for previews/opening on another device. This depends on the browser having a valid Google session.
- Before a cloud JSON update, the function makes a dated copy of the previous JSON file in the same Drive folder. The local snapshot is kept in localStorage; if it cannot be saved (for example, browser storage is full), the sync stops before modifying Drive.
- These checks are code-level safeguards only. A real end-to-end test on a separate Netlify staging site is still required.

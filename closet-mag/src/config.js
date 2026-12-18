// Central settings. Imported by the browser app and by the Netlify Functions.

// Rename the whole site here. Run `npm run icons` afterwards to refresh the app icons.
export const SITE_NAME = 'CLOSET MAG';

// Uploads per day (Europe/Berlin calendar day). null = unlimited.
export const DAILY_UPLOAD_LIMIT = null;

// Session cookie lifetime.
export const SESSION_DAYS = 30;

// Brute-force protection for the login.
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

// Claude model used to tag clothing photos.
export const TAG_MODEL = 'claude-haiku-5-5';

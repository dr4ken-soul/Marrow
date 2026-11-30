# Crew App design

The Vite ESM bundle externalizes React and @kirocrew/app-sdk. The backend bridge wraps core drift checks and writes crew events to SQLite. A 30 minute cron triggers re-verification.

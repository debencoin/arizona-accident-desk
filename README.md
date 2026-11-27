# Arizona Accident Desk
A public Arizona crash-data resource and two-county inbound callback funnel operated by Fast Elite Rehabilitation LLC. The public site offers visitor-initiated calls and texts to the clinic. The app collects only first name, phone, county and recipient choice in configured live mode. This release is for evaluating the workflow with partner firms.

## What's new in v0.2
Optional visitor triage (Hot/Warm/Cool/Has counsel) orders the desk by priority with a live wait timer. A PII-free staff alert goes out through `ALERT_WEBHOOK_URL`, and the desk auto-refreshes every minute. See PLAYBOOK.md for the county acquisition plan.

## Run
Use Node 24. Run `npm test`, then `npm start` and open http://localhost:3000. No dependency install required. Open /data for public datasets and CSV, /pima or /maricopa for landing pages, and /desk for intake. Default mode opens the visitor’s dialer or message composer. The visitor must call or send. These contacts go directly to the clinic and are not counted in the online queue. The clinics and firms only see their own callback permissions and statuses. Staff must open or refresh the desk and call manually. “Booked” records the staff member's disposition, without calendar synchronization.

## Deploy
Render Web Service, Node 24, build command `node --check server.mjs`, start `npm start`, health path /healthz. Default mode is direct phone intake. Dockerfile also supplied. Use a separate service for a live pilot. An ephemeral free filesystem is unsuitable for live intake.

## Live pilot configuration
Set INTAKE_MODE=live, DATA_PATH to an absolute SQLite file path on a mounted durable volume, DATA_KEY to a 32-byte hex encryption key, PT_KEY to a random workspace key of at least 32 characters. For the named firm set FIRM_NAME, FIRM_CONTACT and a different LEGAL_KEY. Without a firm only the clinic option appears. Use a fresh random key per purpose (openssl rand -hex 32). Keep backups of the data encryption key securely with tested recovery procedures. One service instance per database volume. TLS required. Rotating DATA_KEY requires re-encryption before deployment. Changing partner name removes old recipient rows from the new queue. The deployment supports one named legal partner and the clinic.

Optional ANTHROPIC_API_KEY and ANTHROPIC_MODEL enable an on-demand Claude channel brief. Requests send grouped county, channel and booking counts only. Without credentials, a clearly labeled local rule supplies the brief. No live model call is required for intake. No ad account or automated messaging service is connected. Direct contact uses the visitor’s phone. No advertising spend was authorized.

## Claude handoff
Start with RESEARCH.md. Run the included regression test before changing routing. The Node HTTP server uses SQLite transactions and role-scoped queries. A submission has a random idempotency identifier and a private withdrawal code. The field encryption covers the name and phone. Source attribution uses a channel allowlist. Never put case facts in campaign URLs. Consent text, recipient and timestamp are recorded. Withdrawal removes accessible contact data and blocks reopening. Backups require a separate retention policy. Keep the data page public and independent of callback requests.

Before actual client collection, have the participating firm and clinic approve business arrangements, recipient copy, privacy notice and vendor contracts, determine HIPAA/BAA obligations, configure per-staff identity/MFA, audit trail, backups, retention and callback coverage. This prototype uses shared role keys, manual booking, single-process rate limiting and a single firm. Live mode is a working pilot implementation, not a claim of HIPAA certification. For larger rollout, use individual accounts, a managed database, an outbox for staff alerts and one permission record per named organization. Add firm conflict screening to the firm's own system. A request is not a retained case, and a PT request is not a patient visit.

/data#live and /api/incidents retrieve current crash-classified dispatches from the PAG TransView public incident list and Phoenix Fire regional active-incident service. Each feed is checked on demand with a 60-second shared cache. Regional dispatch coverage is partial. Unavailable feeds and successful empty results are reported separately. This endpoint is independent of intake mode.

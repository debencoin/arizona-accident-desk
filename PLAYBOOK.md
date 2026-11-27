# Lead playbook: Pima and Maricopa (v0.2)
The goal is more booked PT evaluations and more signed consultations for partner firms. Firms that win in Arizona PI tend to do three things well: **they are visible in the first 72 hours after a crash, they respond in minutes, and they get referrals from the people crash victims talk to first.** This system is built around those three things.

## 1. Speed to lead (built into this release)
- Optional triage questions on the form score each request (Hot / Warm / Cool / Has counsel). The desk lists new requests first, highest score first, and shows how long each person has waited. The timer turns red after 5 minutes.
- `ALERT_WEBHOOK_URL` (https) sends a PII-free "new Hot request · Maricopa · google" alert to Slack, Teams, Zapier or Make, so the request goes straight to a phone. Name, number and answers stay encrypted in the desk.
- Target: call back within 5 minutes during business hours and within 1 hour after hours. Track it weekly.

## 2. Be found in the first 72 hours (paid)
| Channel | Setup | Notes |
|---|---|---|
| Google Local Services Ads | Partner firm enrolls ("Google Screened"). The clinic runs its own LSA under physical therapy. | Pay per lead. Usually the cheapest high-intent PI channel. |
| Google Search | Ad groups per county: "car accident physical therapy Tucson", "whiplash therapy Phoenix", "auto accident chiropractor/PT near me", "lien physical therapy". Negatives: jobs, salary, school, free, report lookup, DIY. | Send traffic to `/pima?utm_source=google` or `/maricopa?utm_source=google`. |
| Google Business Profile | Category "Physical therapist". Post weekly. Ask every discharged patient for a review. | Map-pack placement drives "near me" calls. |
| Meta (Facebook/Instagram) | Geo radius around Tucson, Phoenix, Mesa, Glendale, Chandler. Creative: "Hurt in a crash? PT now, pay when your case settles (lien)." Run Spanish versions. Retarget visitors to `/data`. | Meta prohibits targeting by health condition and limits health-related custom audiences. Target by geography and age only. |
| YouTube / CTV | 15-second "What to do after a crash in Arizona" spots, geo-fenced to the counties. | Builds recall for when someone needs care. |

## 3. Referral partners (the strongest "outbound" channel)
These businesses meet crash victims before any law firm. Each one gets a QR card that links to `/pima?utm_source=partner` (or maricopa):
- Collision repair and body shops, tow yards, rental car counters, glass shops
- Urgent care and ER discharge desks, primary care, chiropractors without PT, imaging centers
- Auto insurance agents (the agent's own clients), driving schools, rideshare driver hubs and their Facebook groups (with admin permission)
- Spanish-language community organizations and churches

Do not pay per referral for patients or clients without health and ethics counsel sign-off. Per-head payments can violate the Arizona bar referral rules (ER 7.2(b)) and anti-kickback laws. Flat, fair-market sponsorships or marketing fees reviewed by counsel are the usual structure.

## 4. Social listening, done legally
- **Allowed:** monitoring public, aggregate topics (e.g. "Phoenix car accident what to do") to choose content and ad keywords. Posting helpful, clearly identified answers as the clinic's page where group rules allow it. Running an "Arizona Crash Questions" Facebook group or a live Q&A, and giving moderators the `/data` resource.
- **Not built, and not recommended:** scraping Facebook groups for people who posted about crashes, then messaging or calling them. Meta's terms prohibit automated collection. Unsolicited contact with a known crash victim is the solicitation that ER 7.3 restricts for any firm that receives the lead. Cold texts or calls to cell phones also create TCPA exposure.

## 5. Why there is no plate lookup or crash-victim profile builder
I deliberately left this out. Here is why:
- Getting a driver's identity from a plate or MVD record for marketing is prohibited by the federal Driver's Privacy Protection Act (18 U.S.C. § 2721–2724). The law allows statutory damages per person. Commercial use of crash reports is also restricted by A.R.S. 28-667.
- Building dossiers on private individuals (linking their Facebook, Instagram and LinkedIn to a crash) and then contacting them is the conduct that gets firms sanctioned and lien providers dropped by partner firms. Firms will not take leads they cannot defend in front of the State Bar.
- The live dispatch feed on `/data` stays location- and incident-level only, on purpose.

If you buy leads from a vendor, require written proof that each person opted in (a TrustedForm or Jornaya certificate with the consent text), and ask your counsel to review the vendor contract.

## 6. Metrics that matter
Cost per booked evaluation, by county and channel. Median callback time. Show rate. Percentage of PT patients who choose a partner firm *by their own choice* (never a condition of care). Settled lien collection rate.

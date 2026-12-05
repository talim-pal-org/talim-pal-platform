```markdown
# Containers & Core Flows — Talim-Pal
1. **Onboarding & Verification Vault:** User signs up with a role -> submits `dotm_license`, `ctevt_certificate`, `bluebook`, or `osh_pass` -> starts `pending` -> reviewed/verified -> supports compliant workforce & fleet profiles.
2. **Authoring & LMS -> Passport -> Gate:** Studio/author saves `modules_json` into `studio_courses` -> learner completes module & quiz -> score evaluated against `passing_score` (`>= 80%` default) -> active `osh_passports` record issued -> Site Gate Inspector evaluates QR/code fail-closed.
3. **Rentals & Maintenance (Phased):** Listings, availability, and bookings/servicing tracked in Supabase alongside verification status.
```[cite: 3, 5, 7]

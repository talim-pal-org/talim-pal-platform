
```markdown
# Talim-Pal Platform (`talim-pal-platform`)

> **For Gemini & Organization Developers:** Read this file and `ARCHITECTURE.md` first so every prompt, SQL migration, UI change, and audit note preserves the same domain model, roles, security rules, and design intent.

## 1. Who We Are & What We Are Building
- **Parent / Operating Entity:** **Harihara Technical Solutions and Enterprises Pvt. Ltd.** (Nepal)
- **GitHub Organization:** `talim-pal-org` | **Repository:** `talim-pal-platform`
- **Brand / Platform:** **Talim-Pal** (*Talim* = training, *Pal* = partner/friend, with ties to **Nepal**)
- **Primary Mission:** Connect learners and workers with accredited vocational and safety training—covering **heavy machinery** (excavators, cranes, loaders, backhoes, bulldozers, rollers), **commercial freight & transport** (trucks, 18-wheelers, tippers), **light/2-wheeler & 4-wheeler driving**, and **workplace life safety / OHS** (aligned with Nepal's Labor Act 2074 and DoR OHS guidelines)—expanding across phases into **vehicle, HVAC, and critical infrastructure maintenance/operations training**, plus **equipment/vehicle rentals and maintenance/servicing**.
- **Target Markets:** Primary focus on **Nepal** (NPR, local gateways such as eSewa/Khalti/Fonepay, OCR/PAN/VAT/MOA/DoI/DoC/CTEVT/DoTM context) with secondary expansion considerations for **Australia** (AUD / Stripe, IP Australia).

## 2. Tech Stack & Single Source of Truth
- **Central Backend:** **Supabase** (`TalimPal-Central` — Auth, PostgreSQL, Storage, Edge Functions).
- **Web Frontend:** React + Tailwind CSS built via **Lovable** and synced with this GitHub repository.
- **Standalone Authoring:** **TalimPal Studio** (`studio.talimpal.com` / studio workflow) publishing structured `modules_json` into `studio_courses`.
- **Future Mobile App:** **FlutterFlow** sharing the same central Supabase backend.

## 3. Where to Look in This Repo
- **Design goals, roles, tokens & invariants:** `ARCHITECTURE.md`
- **System diagrams, flows & state rules:** `docs/c4/` and `docs/adr/`
- **Database schema, RLS, JSON schema & TypeScript types:** `docs/contracts/`
- **Bug history & root-cause lessons:** `docs/debug-ledger.md`
- **Study/quiz verification checkpoints:** `docs/study-scrutiny-log.md`
- **IP & corporate governance index (restricted):** `ip-evidence/`
- **Supabase migrations & Edge Functions:** `supabase/migrations/` and `supabase/functions/`
- **Web app workspace:** `apps/web/`

## 4. Non-Negotiable Rules for Contributors & AI Tools
1. Keep this repository **Private**.
2. **Never** commit `.env` files, API keys, passwords, tokens, or raw identity/license/bluebook/PAN/OCR scans.
3. Keep **Row-Level Security (RLS)** enabled on all Supabase tables with explicit policies.
4. Enforce **fail-closed** behavior on QR site gate checks (`ACCESS DENIED` when missing, inactive, or expired) and enforce passing thresholds (`>= 80%` default) before issuing `osh_passports`.
```[cite: 3, 5, 6, 7, 8, 9]


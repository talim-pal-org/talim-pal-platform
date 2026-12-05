```markdown
# Talim-Pal — Architecture, Design Intent & Invariants

## Design Intent & Product Positioning
- **Compliance & Trust First:** In Nepal's construction, transport, and vocational landscape, verified credentials (DoTM licenses, CTEVT/NSTB skills, Bluebooks, and OHS passes) and audit-ready compliance logs give contractors, institutes, operators, and rental/service providers strong reasons to stay on the platform.
- **Phased Execution:**
  1. **Core Trust & Training:** Role onboarding, Credential Verification Vault, LMS micro-modules (`modules_json`), OHS Digital Passports (`osh_passports`), and Site Gate Inspector.
  2. **Expanded Trades & Ecosystem:** Vehicle, HVAC, and critical infrastructure maintenance/operations training, plus equipment/vehicle rentals and servicing flows.
  3. **Scale & Cross-Market Readiness:** Multi-region/currency growth (Nepal primary, Australia secondary) and shared mobile access via FlutterFlow.

## Visual Tokens & Canonical Roles
- **Design Tokens:** Slate Charcoal (`#1A1D20`) primary dark surface, Safety Yellow (`#FFB800`) primary accent, high-contrast light text.
- **Roles (`public.users.role`):** `'operator' | 'institute' | 'rental_provider' | 'contractor' | 'admin'`
- **Document Types (`public.verifications.document_type`):** `'dotm_license' | 'ctevt_certificate' | 'bluebook' | 'osh_pass'`
- **Verification Statuses (`public.verifications.verification_status`):** `'pending' | 'under_review' | 'verified' | 'rejected'`

## Non-Negotiable System Invariants
1. **RLS Enforced Everywhere:** Every table in `public` has RLS enabled (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) with explicit policies—never rely only on client-side UI hiding.
2. **PostgreSQL Integrity Constraints:** Foreign keys, `UNIQUE` constraints, and `CHECK` constraints enforce valid enums, scores, and relationships at the database layer.
3. **Quiz Threshold Gate:** An `osh_passports` record is issued/activated only when required course/assessment criteria are satisfied (default threshold: `>= 80%`).
4. **Fail-Closed Site Gate:** Unknown QR hashes, inactive passes (`is_active = false`), expired passes (`valid_until < current_date`), or failed prerequisite checks must deny entry (`ACCESS DENIED`).
5. **Auditability & Scrutiny:** Every architectural choice belongs in `docs/adr/`, every bug in `docs/debug-ledger.md`, and every study/edge-case verification in `docs/study-scrutiny-log.md`.
6. **Secret & PII Hygiene:** Never commit credentials, `.env` values, or raw personal/corporate documents to Git.
```[cite: 3, 5, 6, 7, 8]

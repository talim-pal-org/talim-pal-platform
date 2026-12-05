```markdown
# State Machines & Invariants — Talim-Pal
- **Verification Status:** `pending` -> `under_review` -> `verified` or `rejected` (enforced via SQL `CHECK` constraint).
- **OHS Passport Gate:** Must exist, have `is_active = true`, have `valid_until >= today`, and pass prerequisite checks to return `VERIFIED`; any failure returns `ACCESS_DENIED`.
```[cite: 5, 7]

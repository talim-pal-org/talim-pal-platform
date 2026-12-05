```markdown
# Study & Scrutiny Log

| Focus Area | What to Verify | Test / Check | Status |
| :--- | :--- | :--- | :--- |
| SQL & Constraints | `CHECK`, `UNIQUE`, and FKs reject invalid rows | Test invalid role/status insert in SQL Editor | Pending |
| Row-Level Security | Role-scoped reads/writes/updates enforced | Test non-admin status update or cross-user read | Pending |
| Credential & Expiry Logic | `pending` vs `verified`, `is_active`, `valid_until` | Test expired date and `is_active = false` | Pending |
| LMS & Passports (`>= 80%`) | `modules_json` schema and score gate | Test score `< 80%` (blocked) vs `>= 80%` (issued) | Pending |
| QR Site Gate | Fail-closed denial on unknown/inactive/expired | Test unknown hash -> `ACCESS DENIED` | Pending |
| Corporate, Legal & IP | Private repo, no secrets/scans in Git, entity alignment | Check Git status & Harihara Pvt. Ltd. records | Pending |
```[cite: 5, 6, 7, 8]

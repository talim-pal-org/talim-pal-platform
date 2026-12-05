```markdown
# Debug & Scrutiny Ledger

| Date | Slice / Area | Symptom | Layer (`Schema` / `RLS` / `Logic` / `UI`) | Root Cause | Fix & Prevention Rule | Study Checkpoint Question |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-04 | Day-1 Backbone | Truncated `CHECK` or missing RLS policies in early drafts | Schema / RLS | Early notes lacked full constraints & policies | Commit complete `supabase-schema.sql` & `rls-policies.sql` | Why does enabling RLS without matching policies deny access? |
```[cite: 5]
training_vouchers open SELECT was replaced with public.redeem_training_voucher(p_code) on 2026-12-05.

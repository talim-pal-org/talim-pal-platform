```markdown
# ADR-0004: Fail-Closed QR Site Gate Evaluation
- **Decision:** Deny access (`ACCESS_DENIED`) whenever a passport lookup is missing, inactive, or expired.
- **Reason:** Site safety inspections must never accidentally grant entry on stale, invalid, or erroring lookups.
```[cite: 5]

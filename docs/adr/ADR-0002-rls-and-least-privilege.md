```markdown
# ADR-0002: Row-Level Security & Least Privilege
- **Decision:** Enable RLS on all `public` tables and write explicit policies using helper role/profile lookups.
- **Reason:** Prevents unauthorized cross-user access or privilege escalation even if a client UI has a bug.
```[cite: 5]

# Sample data

These fixtures are intentionally synthetic. They make the demo repeatable and safe to publish.

- `catalog-sample.json` shows a healthy service catalog entity and a deprecated service with incomplete ownership.
- `request-plan.json` shows the structured result expected from a valid self-service request before approval.
- The full runtime fixtures live in `src/catalog.ts`; the API export endpoint returns the evaluated snapshot.

Do not replace these files with production hostnames, credentials, on-call contacts, security findings, or cloud account data.

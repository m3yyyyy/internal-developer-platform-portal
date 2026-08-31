# Five-minute demo

## 1. Establish the platform context

Open the dashboard and point out the readiness score, catalog size, ownership coverage, SLO coverage, and visible `NoData` count. Explain that every value comes from local synthetic fixtures.

## 2. Follow evidence into a service

In the service catalog, select `identity-gateway`. Its registered availability is below its target, so Reliability fails even though other controls pass. Then select `legacy-reporter`: missing observability produces `NoData`, not a false failure or pass.

## 3. Show dependency and ownership context

Select `customer-web` and follow its dependencies. Show the owning team, on-call route, repository metadata, delivery signals, and cost budget without leaving the portal.

## 4. Preview a golden path

Choose **Node HTTP API** and click **Use this path**. Generate the prefilled `inventory-api` request. The result should be `pending-approval`, with six policy checks and six simulation-only plan steps.

## 5. Demonstrate the human gate

Approve the plan with a reviewer and justification. Point out both `executionPerformed: false` fields and the new audit event. Approval records accountability; it does not provision anything.

## 6. Demonstrate fail-closed policy

Create a new request using Tier 0 and the Payments team. The plan is blocked because this demo policy reserves Tier 0 ownership for Identity. The blocked plan has no approval controls.

## 7. Close with engineering quality

Open the JSON export, GitHub Actions workflow, tests, Docker/Render setup, architecture diagram, and security notes. Emphasize that the MVP models the product and safety boundary without pretending to be a production control plane.

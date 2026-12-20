# ShipContext — Release Readiness & Cross-Tool Context Engine

**ShipContext** is a native Atlassian Forge application built for **Codegeist 2026: Build with context. Ship with confidence.** It connects Jira issue metadata, upstream dependency graphs, and Confluence Architecture Decision Records (ADRs) / runbooks into a real-time **Ship Confidence Score (0–100)**—accessible directly inside Jira issues, across an entire Jira Project Release Board, and through a custom **Rovo AI Agent (`ShipContext Release Advisor`)**.

---

## Key Capabilities

1. **Jira Issue Readiness Panel (`jira:issuePanel` — Native UI Kit)**
   - Automatically evaluates the active Jira ticket across **5 weighted engineering gates**:
     - **Dependency & Blocker Clearance (30 pts):** Detects unresolved `is blocked by` links and flags open upstream blockers.
     - **Acceptance Criteria & Scope (25 pts):** Parses Atlassian Document Format (ADF) descriptions for verifiable acceptance criteria and Definition of Done markers.
     - **Confluence Runbook & ADR Context (20 pts):** Queries connected Confluence via CQL (`@forge/api`) to surface matching runbooks and design documents. If Confluence is not connected or permission is missing, the UI displays an explicit warning and continues with Jira-only checks.
     - **Rollback & Operational Safety (15 pts):** Checks for rollback steps, feature flags, database migration notes, and monitoring alerts.
     - **Ownership & Metadata Hygiene (10 pts):** Verifies assignee ownership and component/label tagging.
   - **One-Click Jira Audit Comment:** Publishes a formatted ADF release readiness report directly into Jira issue comments.

2. **Project-Wide Release Board (`jira:projectPage` — Native UI Kit)**
   - Aggregates live readiness scores for up to 12 active issues returned by the project query, highlighting total open blockers, average ship confidence, and issues ready for deployment.

3. **Rovo AI Release Advisor (`rovo:agent` + 3 `action` modules)**
   - Exposes three Forge actions (`analyze-issue-readiness`, `find-confluence-runbooks`, and `post-readiness-audit`) so teams can ask Rovo in natural language whether a ticket is safe to ship and which Confluence runbooks apply.

4. **Event-Driven Background Re-Evaluation (`trigger` on `avi:jira:updated:issue`)**
   - Automatically recalculates and caches issue readiness in Forge Storage (`@forge/api`) whenever an issue is updated.

---

## Important readiness note

This repository is Forge source code, not an already deployed app. The placeholder app ID must be replaced by `forge register`, and a real Atlassian Cloud site is required to validate the manifest, deploy, install, connect Confluence, and generate the judge installation link. Unit tests passing does not prove that the hosted Jira/Confluence integration has been deployed. The project board currently evaluates up to 12 active issues per refresh. A `READY TO SHIP` verdict requires all five gates to pass; a high numeric score alone is not enough.

For the complete Windows PowerShell command sequence, Atlassian setup, installation-link steps, and final submission checks, see [`docs/FINAL_SETUP_CHECKLIST.md`](docs/FINAL_SETUP_CHECKLIST.md).

## Prerequisites & Setup Instructions

### 1. Install Forge CLI & Log In
```bash
npm install -g @forge/cli
forge login
```
*(Log in using your Atlassian Cloud Developer account and API token.)*

### 2. Install Project Dependencies & Run Unit Tests
```bash
npm install
npm test
```

### 3. Register Your App ID in Atlassian Developer Console
Run the following command inside the project root so Forge assigns your unique Developer Console App ID into `manifest.yml`:
```bash
forge register
```
Copy the generated `id` (`ari:cloud:ecosystem::app/...`) from `manifest.yml`—you will need this App ID for your Devpost submission form.

### 4. Deploy & Install on Your Atlassian Cloud Site
```bash
forge deploy
forge install
```
Jira is the required app and Confluence is an optional connected app. Install ShipContext into Jira first. To enable cross-tool documentation search, connect the same site’s Confluence app to ShipContext in Atlassian Administration; Jira-only checks still run if Confluence is not connected.

### 5. Generate the Installation Link for Judges
1. Open the [Atlassian Developer Console](https://developer.atlassian.com/console/myapps/).
2. Select **ShipContext**.
3. Go to **Distribution** in the left sidebar, switch distribution status to **Sharing**, fill in the required fields, and copy the **Installation Link** to paste into Devpost.

---

## Project Structure

```text
shipcontext-forge/
├── manifest.yml                      # Forge modules (Jira IssuePanel, ProjectPage, Rovo Agent, Actions, Trigger)
├── package.json                      # Dependencies (@forge/api, @forge/react, @forge/resolver, @forge/bridge)
├── src/
│   ├── index.js                      # Forge Resolver, Rovo Action handlers & Jira event trigger
│   ├── backend/
│   │   ├── readinessEngine.js        # Deterministic 5-gate release readiness & ADF formatting engine
│   │   └── atlassianService.js       # Jira REST v3, Confluence CQL search & Forge Storage integration
│   └── frontend/
│       └── index.jsx                 # Native Forge UI Kit components (Issue Panel & Project Release Board)
├── tests/
│   └── readinessEngine.test.js       # Automated unit tests using Node.js test runner
└── docs/
    ├── DEVPOST_SUBMISSION.md         # Complete ready-to-paste Devpost form answers
    └── DEMO_VIDEO_SCRIPT.md          # Under-4-minute YouTube demo video script & shot list
```


## MCP support (bonus: Best app with Atlassian MCP)

`manifest.yml` declares a `rovo:mcp` module (`ShipContext MCP`) exposing `analyze-issue-readiness`, `find-confluence-runbooks` and `post-readiness-audit` as MCP tools. Third-party agents connect to `https://mcp.atlassian.com/forge/<app-uuid>` after a site admin enables external access. Drop `skills/shipcontext-release-readiness/SKILL.md` into your agent to teach it when and how to use the tools. Note: Atlassian requires `app.rovo` metadata for `rovo:mcp` apps from 5 Jan 2027; add it per the current Forge docs if `forge lint` asks for it.

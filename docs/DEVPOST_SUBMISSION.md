# Codegeist 2026 — Devpost Submission Copy-Paste Guide

Use the sections below to fill out every field on the **Codegeist 2026** Devpost submission form cleanly and accurately.

---

## 1. Project Name
**ShipContext — Release Readiness & Cross-Tool Context Engine**

## 2. Elevator Pitch (Tagline)
Turns scattered Jira blockers, acceptance criteria, and Confluence runbooks into an actionable Ship Confidence Score and Rovo Release Advisor.

## 3. Category & Bonus Prize Selection
- **Main Category:** `Apps for Software Teams`
  - *Short Explanation:* ShipContext gives software engineering teams unified pre-release context directly inside Jira issues and project boards—preventing premature deployments caused by hidden upstream blockers, missing acceptance criteria, or unlinked operational runbooks.
- **Bonus Prize:** `Best Agents - Rovo/Assignable agents`
  - *Short Explanation:* ShipContext implements a custom `rovo:agent` (**ShipContext Release Advisor**) backed by three Forge `action` modules (`analyze-issue-readiness`, `find-confluence-runbooks`, and `post-readiness-audit`) that inspect live Jira dependencies, search Confluence documentation, and publish structured audit comments.

- **Bonus Prize (second):** `Best app with Atlassian MCP`
  - *Short Explanation:* The same three actions are also exposed through a `rovo:mcp` module (**ShipContext MCP**), so third-party agents (Claude, Cursor, etc.) can call release-readiness checks, Confluence runbook search and audit posting. An open-source `skills/shipcontext-release-readiness/SKILL.md` is included for users to add to their own agents. Endpoint: `https://mcp.atlassian.com/forge/<app-uuid>` (an admin must enable external access for the site).

## 4. About the Project (Description & Technical Architecture)

### Inspiration
Modern software teams ship fast, yet critical deployment context remains fragmented across tools: a Jira story looks "Ready for QA," while an upstream database migration ticket is still blocked, rollback notes are missing, and the relevant Confluence deployment runbook is buried in another space. ShipContext solves this by synthesizing cross-tool Atlassian context into a transparent, deterministic **Ship Confidence Score (0–100)** right where engineers work.

### What It Does
- **In-Issue Readiness Panel (`jira:issuePanel`):** Audits any Jira issue across five weighted engineering gates:
  1. *Dependency & Blocker Clearance (30 pts)* — Inspects `issuelinks` to catch unresolved `is blocked by` dependencies.
  2. *Acceptance Criteria & Scope (25 pts)* — Parses Atlassian Document Format (ADF) descriptions for verifiable acceptance criteria and Definition of Done checklists.
  3. *Confluence Runbook & ADR Context (20 pts)* — Queries Confluence via CQL (`@forge/api`) to surface matching runbooks and Architecture Decision Records.
  4. *Rollback & Operational Safety (15 pts)* — Detects rollback plans, feature flags, migration notes, and monitoring signals.
  5. *Ownership & Metadata Hygiene (10 pts)* — Confirms active assignee ownership and component/label tagging.
- **One-Click Audit Comment:** Publishes a rich ADF summary table directly onto the Jira ticket for release sign-off.
- **Project Release Board (`jira:projectPage`):** Scans active issues across a Jira project to display overall sprint readiness, open blocker counts, and average ship confidence.
- **ShipContext Release Advisor (`rovo:agent`):** Allows developers and release managers to query readiness and search Confluence runbooks conversationally via Rovo.
- **Automatic Event Sync (`avi:jira:updated:issue`):** Re-evaluates and caches issue readiness in Forge Storage whenever an issue changes.

### How We Built It
- **Platform:** Atlassian Forge (`nodejs22.x` runtime) with zero external servers.
- **Frontend:** Native Forge UI Kit (`@forge/react` and `@forge/bridge`) rendering both the Issue Panel and Project Page from a single modular React entry point.
- **Backend & APIs:** `@forge/resolver` and `@forge/api` integrating Jira REST API v3 (`/rest/api/3/issue`, `/rest/api/3/search/jql`, `/rest/api/3/issue/{key}/comment`), Confluence Content Search CQL API (`/wiki/rest/api/content/search`), and Forge App Storage (`storage`).
- **Rovo Integration:** `rovo:agent` paired with three typed `action` modules (`GET` and `CREATE` verbs) in `manifest.yml`.

### How It Meets the Main Technology Requirement
ShipContext is built 100% on Atlassian Forge using native Forge UI Kit (`render: native`), Forge Resolvers, Forge App Storage, a Jira issue-update event trigger, and Rovo Agent/Action modules, integrating directly with **Jira**, **Confluence**, and **Rovo**.

---

## 5. Step-by-Step Testing Instructions for Judges

1. **Install the App:**
   - Click the Forge **Installation Link** generated after production deployment and Sharing is enabled. Install **ShipContext** onto a Jira Cloud site. Jira is required; connect Confluence on the same site as an optional app for cross-tool documentation search.
2. **Test the Jira Issue Readiness Panel:**
   - Open any Jira issue in a project (for example, `PROJ-1`).
   - Click the **ShipContext Readiness** panel button under the issue summary.
   - Verify the **Ship Confidence Score (0–100)**, release verdict badge (`READY TO SHIP`, `SHIP WITH CAUTION`, or `HIGH RISK — DO NOT SHIP`), and the 5 gate breakdowns.
   - Click **Post Audit to Jira Comments** and refresh or scroll down to confirm the formatted ADF audit comment appears on the issue.
3. **Test Blocker Detection & Live Re-Scan:**
   - Link another open Jira issue using the **is blocked by** relationship, then click **Re-scan Context** in the ShipContext panel. The score immediately drops and flags the open blocker key.
4. **Test Confluence Runbook Discovery:**
   - Create or ensure a Confluence page exists whose title or body shares keywords with your Jira issue summary (e.g., "Deployment Runbook"), then click **Re-scan Context** to see the Confluence page linked directly in the panel.
5. **Test the Project Release Board:**
   - In the left project navigation sidebar, open **ShipContext Release Board** to view the project-wide readiness table and metrics.
6. **Test the Rovo Agent (`ShipContext Release Advisor`):**
   - Open **Rovo Chat** in Jira or Confluence, select **ShipContext Release Advisor**, and ask:
     - *"Check release readiness for PROJ-1"*
     - *"Find Confluence deployment runbooks for authentication"*

---

## 6. Checklist Reminder Before Clicking Submit
- [ ] Replace placeholder `app.id` in `manifest.yml` by running `forge register`, and paste that exact App ID into Devpost.
- [ ] Confirm the Jira-required / Confluence-optional compatibility model before first deployment; Forge restricts compatibility-model changes after deployment with existing installations.
- [ ] In Atlassian admin, enable external tool access for ShipContext MCP, then test one tool from an MCP client.
- [ ] Run `forge lint`, deploy to production, install on a real test site, and verify Jira panel, project page, Confluence search, Rovo actions, and trigger.
- [ ] Enable **Sharing** in Atlassian Developer Console -> Distribution and verify the Installation Link works in an incognito browser session.
- [ ] Upload the demo video (under 5 minutes) to YouTube as **Public** and paste the URL into Devpost.
- [ ] Confirm Project Start Date, Forge Feedback, AI Tools disclosure, and Eligibility checkboxes are completed.

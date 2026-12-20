# Codegeist 2026 — Demo Video Script (Target Length: 3 Minutes 30 Seconds)

**Recording Guidelines (per Official Rules):**
- Keep total runtime strictly **under 5 minutes** (3:00–3:45 is ideal).
- Upload to YouTube as **Public**.
- Do not use copyrighted background music or third-party trademarks without permission.
- Record screen at 1080p with clear voiceover showing the real working Forge app in Jira, Confluence, and Rovo.

---

### [0:00 – 0:35] Scene 1: The Problem & Introduction
- **On Screen:** Show a Jira ticket with multiple linked issues, comments, and a separate Confluence tab.
- **Narration:**
  > "Shipping software shouldn't feel like a guessing game. Yet before every release, critical context is scattered across Jira tickets, hidden blocking dependencies, and Confluence runbooks. Meet **ShipContext**—a native Atlassian Forge app and Rovo Release Advisor that turns cross-tool Atlassian context into an instant Ship Confidence Score."

### [0:35 – 1:35] Scene 2: Jira Issue Readiness Panel & Blocker Detection
- **On Screen:** Open a Jira issue (`PROJ-12`), click **ShipContext Readiness**, show the 5 engineering gates, link an open blocker (`is blocked by`), and click **Re-scan Context**.
- **Narration:**
  > "Right inside any Jira issue, ShipContext evaluates five engineering gates in real time: blocker clearance, acceptance criteria quality, linked Confluence runbooks, rollback safety notes, and ownership hygiene. Watch what happens when an upstream issue blocks this ticket—ShipContext immediately detects the open dependency, recalculates the confidence score, and flags the exact blocker before anyone deploys."

### [1:35 – 2:15] Scene 3: Confluence Context & One-Click Audit Comment
- **On Screen:** Show the matched Confluence runbook link inside the panel, then click **Post Audit to Jira Comments** and show the formatted comment added to the ticket.
- **Narration:**
  > "ShipContext automatically queries Confluence via CQL to surface relevant Architecture Decision Records and deployment runbooks. With one click, engineers can publish a structured release readiness audit directly into Jira comments for transparent sign-off."

### [2:15 – 2:55] Scene 4: Project Release Board & Rovo Release Advisor
- **On Screen:** Open **ShipContext Release Board** in the Jira project sidebar, then open **Rovo Chat**, select **ShipContext Release Advisor**, and ask: *"Check release readiness for PROJ-12"*.
- **Narration:**
  > "At the project level, the ShipContext Release Board gives tech leads a live overview of sprint readiness across every active issue. And for teams using Rovo, our custom **ShipContext Release Advisor** agent invokes native Forge actions to audit issues, search Confluence runbooks, and post readiness reports conversationally."

### [2:55 – 3:25] Scene 5: Architecture & Closing
- **On Screen:** Briefly show `manifest.yml` (`jira:issuePanel`, `jira:projectPage`, `rovo:agent`, `action`, `trigger`) and return to the green `READY TO SHIP` badge.
- **Narration:**
  > "Built 100% on Atlassian Forge with native UI Kit, Forge Storage, event triggers, and Rovo actions, ShipContext gives every team the context to ship with confidence. Thank you."

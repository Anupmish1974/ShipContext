---
name: shipcontext-release-readiness
description: Check whether a Jira issue is safe to ship, find related Confluence runbooks/ADRs, and optionally post a readiness audit comment, using the ShipContext MCP tools.
---

# ShipContext release readiness

Use when the user asks "is PROJ-123 ready to ship?", "what blocks this release?" or "find the runbook for X".

1. Call `analyze-issue-readiness` with `issueKey` first. It returns a 0-100 score, a verdict (READY TO SHIP only if all five gates pass), unresolved blockers (with keys) and recommendations.
2. Call `find-confluence-runbooks` with `query` (feature or service keywords) to surface ADRs, runbooks and deployment checklists.
3. Summarise: verdict, score, blocker keys, missing gates, links to docs. Do not invent data not returned by the tools.
4. Call `post-readiness-audit` ONLY if the user explicitly asks to save or publish the report to Jira.

If Confluence is not connected, report the returned warning and continue with the Jira-only result.

/**
 * Deterministic ShipContext Release Readiness & Risk Scoring Engine.
 * Evaluates Jira issue metadata, dependency links, and matched Confluence docs
 * across five weighted engineering gates (0-100 score).
 */

function extractPlainText(adfOrString) {
  if (!adfOrString) return '';
  if (typeof adfOrString === 'string') return adfOrString;
  const chunks = [];
  function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (typeof node.text === 'string') {
      chunks.push(node.text);
    }
    if (Array.isArray(node.content)) {
      for (const child of node.content) {
        walk(child);
      }
    }
  }
  walk(adfOrString);
  return chunks.join(' ').replace(/\s+/g, ' ').trim();
}

function evaluateBlockers(issueLinks = []) {
  const unresolvedBlockers = [];
  const resolvedBlockers = [];

  for (const link of issueLinks) {
    const inwardType = (link.type?.inward || '').toLowerCase();
    const outwardType = (link.type?.outward || '').toLowerCase();

    if (link.inwardIssue && inwardType.includes('blocked by')) {
      const statusCategory = (link.inwardIssue.fields?.status?.statusCategory?.key || '').toLowerCase();
      const statusName = link.inwardIssue.fields?.status?.name || 'Unknown';
      const entry = {
        key: link.inwardIssue.key,
        summary: link.inwardIssue.fields?.summary || 'Linked issue',
        status: statusName
      };
      if (statusCategory === 'done') {
        resolvedBlockers.push(entry);
      } else {
        unresolvedBlockers.push(entry);
      }
    } else if (link.outwardIssue && outwardType.includes('blocked by')) {
      const statusCategory = (link.outwardIssue.fields?.status?.statusCategory?.key || '').toLowerCase();
      const statusName = link.outwardIssue.fields?.status?.name || 'Unknown';
      const entry = {
        key: link.outwardIssue.key,
        summary: link.outwardIssue.fields?.summary || 'Linked issue',
        status: statusName
      };
      if (statusCategory === 'done') {
        resolvedBlockers.push(entry);
      } else {
        unresolvedBlockers.push(entry);
      }
    }
  }

  return { unresolvedBlockers, resolvedBlockers };
}

function evaluateReadiness(issue, confluenceDocs = []) {
  const fields = issue?.fields || {};
  const key = issue?.key || 'UNKNOWN';
  const summary = fields.summary || '';
  const descriptionText = extractPlainText(fields.description);
  const combinedText = `${summary} ${descriptionText}`.toLowerCase();

  const gates = [];
  let totalScore = 0;

  // Gate 1: Dependency & Blocker Clearance (30 pts)
  const { unresolvedBlockers, resolvedBlockers } = evaluateBlockers(fields.issuelinks || []);
  let blockerScore = 30;
  let blockerStatus = 'PASS';
  let blockerDetail = 'Zero unresolved blocking dependencies.';
  if (unresolvedBlockers.length > 0) {
    blockerScore = Math.max(0, 30 - unresolvedBlockers.length * 15);
    blockerStatus = 'FAIL';
    blockerDetail = `Blocked by ${unresolvedBlockers.length} open issue(s): ${unresolvedBlockers.map((b) => `${b.key} (${b.status})`).join(', ')}.`;
  } else if (resolvedBlockers.length > 0) {
    blockerDetail = `All ${resolvedBlockers.length} upstream blocker(s) resolved.`;
  }
  totalScore += blockerScore;
  gates.push({
    id: 'blockers',
    name: 'Dependency & Blocker Clearance',
    score: blockerScore,
    maxScore: 30,
    status: blockerStatus,
    detail: blockerDetail
  });

  // Gate 2: Acceptance Criteria & Specification Clarity (25 pts)
  const hasAcceptanceKeywords = /(acceptance criteria|given\s+.*when\s+.*then|expected behavior|definition of done|checklist|- \[ \]|- \[x\])/i.test(descriptionText);
  const isDetailed = descriptionText.length >= 60;
  let specScore = 0;
  let specStatus = 'FAIL';
  let specDetail = 'Missing structured description and explicit acceptance criteria.';
  if (hasAcceptanceKeywords && isDetailed) {
    specScore = 25;
    specStatus = 'PASS';
    specDetail = 'Detailed specification with verifiable acceptance criteria found.';
  } else if (isDetailed || hasAcceptanceKeywords) {
    specScore = 15;
    specStatus = 'WARN';
    specDetail = 'Description present, but explicit Acceptance Criteria / Definition of Done markers are incomplete.';
  }
  totalScore += specScore;
  gates.push({
    id: 'specification',
    name: 'Acceptance Criteria & Scope',
    score: specScore,
    maxScore: 25,
    status: specStatus,
    detail: specDetail
  });

  // Gate 3: Confluence Runbook & ADR Context (20 pts)
  let docsScore = 0;
  let docsStatus = 'FAIL';
  let docsDetail = 'No matching Confluence runbooks, ADRs, or design docs discovered.';
  if (confluenceDocs.length >= 2) {
    docsScore = 20;
    docsStatus = 'PASS';
    docsDetail = `Linked ${confluenceDocs.length} relevant Confluence knowledge page(s).`;
  } else if (confluenceDocs.length === 1) {
    docsScore = 14;
    docsStatus = 'WARN';
    docsDetail = `Found 1 Confluence reference ("${confluenceDocs[0].title}"). Consider linking an operational runbook.`;
  }
  totalScore += docsScore;
  gates.push({
    id: 'confluence',
    name: 'Confluence Runbook & ADR Context',
    score: docsScore,
    maxScore: 20,
    status: docsStatus,
    detail: docsDetail
  });

  // Gate 4: Rollback, Security & Observability Notes (15 pts)
  const hasSafetyNotes = /(rollback|revert|feature flag|migration|monitoring|alert|metric|security|permission|fallback)/i.test(combinedText);
  const safetyScore = hasSafetyNotes ? 15 : 5;
  const safetyStatus = hasSafetyNotes ? 'PASS' : 'WARN';
  const safetyDetail = hasSafetyNotes
    ? 'Operational safety signals (rollback, feature flag, migration, or monitoring) detected.'
    : 'No rollback plan, feature flag, or monitoring notes found in ticket text.';
  totalScore += safetyScore;
  gates.push({
    id: 'operational_safety',
    name: 'Rollback & Operational Safety',
    score: safetyScore,
    maxScore: 15,
    status: safetyStatus,
    detail: safetyDetail
  });

  // Gate 5: Ownership & Sprint Hygiene (10 pts)
  const hasAssignee = Boolean(fields.assignee);
  const hasLabelsOrComponents = (fields.labels && fields.labels.length > 0) || (fields.components && fields.components.length > 0);
  let hygieneScore = 0;
  if (hasAssignee) hygieneScore += 6;
  if (hasLabelsOrComponents) hygieneScore += 4;
  const hygieneStatus = hygieneScore === 10 ? 'PASS' : hygieneScore >= 6 ? 'WARN' : 'FAIL';
  const hygieneDetail = hasAssignee
    ? `Assigned to ${fields.assignee.displayName}${hasLabelsOrComponents ? ' with component/label metadata.' : '; missing component or label tags.'}`
    : 'Unassigned issue — assign an owner before shipping.';
  totalScore += hygieneScore;
  gates.push({
    id: 'hygiene',
    name: 'Ownership & Metadata Hygiene',
    score: hygieneScore,
    maxScore: 10,
    status: hygieneStatus,
    detail: hygieneDetail
  });

  let verdict = 'HIGH RISK — DO NOT SHIP';
  let verdictTone = 'removed';
  const allGatesPassed = gates.every((gate) => gate.status === 'PASS');
  if (unresolvedBlockers.length === 0 && totalScore >= 80 && allGatesPassed) {
    verdict = 'READY TO SHIP';
    verdictTone = 'success';
  } else if (unresolvedBlockers.length === 0 && totalScore >= 55) {
    verdict = 'SHIP WITH CAUTION';
    verdictTone = 'moved';
  }

  const recommendations = gates
    .filter((g) => g.status !== 'PASS')
    .map((g) => `[${g.name}] ${g.detail}`);

  return {
    issueKey: key,
    summary,
    statusName: fields.status?.name || 'Unknown',
    priorityName: fields.priority?.name || 'Medium',
    assigneeName: fields.assignee?.displayName || 'Unassigned',
    score: totalScore,
    verdict,
    verdictTone,
    unresolvedBlockers,
    resolvedBlockers,
    confluenceDocs,
    gates,
    recommendations,
    evaluatedAt: new Date().toISOString()
  };
}

function buildSearchKeywords(summary = '', labels = []) {
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'when',
    'add', 'fix', 'update', 'implement', 'create', 'bug', 'task', 'issue', 'feature'
  ]);
  const words = `${summary} ${(labels || []).join(' ')}`
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  return Array.from(new Set(words)).slice(0, 4);
}

function formatAuditCommentAdf(report) {
  const gateLines = report.gates.map((g) => ({
    type: 'listItem',
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: `[${g.status}] ${g.name} (${g.score}/${g.maxScore}): `, marks: [{ type: 'strong' }] },
          { type: 'text', text: g.detail }
        ]
      }
    ]
  }));

  return {
    version: 1,
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 3 },
        content: [
          {
            type: 'text',
            text: `ShipContext Release Readiness Audit — ${report.verdict} (${report.score}/100)`
          }
        ]
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Automated cross-tool context check across Jira dependencies and Confluence knowledge base:' }
        ]
      },
      {
        type: 'bulletList',
        content: gateLines
      },
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: report.confluenceDocs.length > 0
              ? `Matched Confluence Docs: ${report.confluenceDocs.map((d) => d.title).join(' | ')}`
              : 'Matched Confluence Docs: None found.',
            marks: [{ type: 'em' }]
          }
        ]
      }
    ]
  };
}

module.exports = {
  extractPlainText,
  evaluateBlockers,
  evaluateReadiness,
  buildSearchKeywords,
  formatAuditCommentAdf
};

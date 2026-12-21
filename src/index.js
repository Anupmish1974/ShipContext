const { default: Resolver } = require('@forge/resolver');
const {
  runIssueAudit,
  fetchProjectReadinessBoard,
  publishAuditComment,
  searchConfluenceContext
} = require('./backend/atlassianService');
const { buildSearchKeywords } = require('./backend/readinessEngine');

const resolver = new Resolver();

resolver.define('getIssueReadiness', async ({ context, payload }) => {
  const issueKey = payload?.issueKey || context?.extension?.issue?.key;
  if (!issueKey) {
    throw new Error('No Jira issue key found in context.');
  }
  return runIssueAudit(issueKey, true);
});

resolver.define('postReadinessComment', async ({ context, payload }) => {
  const issueKey = payload?.issueKey || context?.extension?.issue?.key;
  if (!issueKey) {
    throw new Error('No Jira issue key provided for publishing audit comment.');
  }
  return publishAuditComment(issueKey);
});

resolver.define('getProjectBoard', async ({ context, payload }) => {
  const projectKey = payload?.projectKey || context?.extension?.project?.key;
  if (!projectKey) {
    throw new Error('No Jira project key found in context.');
  }
  const items = await fetchProjectReadinessBoard(projectKey);
  const total = items.length;
  const readyCount = items.filter((i) => i.verdict === 'READY TO SHIP').length;
  const blockedCount = items.filter((i) => i.blockerCount > 0).length;
  const avgScore = total > 0 ? Math.round(items.reduce((acc, i) => acc + i.score, 0) / total) : 0;

  return {
    projectKey,
    total,
    readyCount,
    blockedCount,
    avgScore,
    items,
    hasCachedItems: items.some((item) => item.isCached === true)
  };
});

// Rovo Action 1: Analyze issue readiness
async function rovoAnalyzeIssue(payload, context) {
  const issueKey = payload?.issueKey || payload?.context?.jira?.issueKey || context?.extension?.issue?.key || context?.jira?.issueKey;
  if (!issueKey) {
    return { error: 'Please specify a valid Jira issueKey (e.g., PROJ-1).' };
  }
  return runIssueAudit(issueKey.trim().toUpperCase(), true);
}

// Rovo Action 2: Find Confluence runbooks
async function rovoFindRunbooks(payload) {
  const rawQuery = payload?.query || '';
  const keywords = buildSearchKeywords(rawQuery, []);
  const effectiveKeywords = keywords.length > 0 ? keywords : [rawQuery.trim()].filter(Boolean);
  const docs = await searchConfluenceContext(effectiveKeywords);
  return {
    query: rawQuery,
    matchedCount: docs.length,
    documents: docs
  };
}

// Rovo Action 3: Post readiness audit comment to Jira
async function rovoPostAudit(payload, context) {
  const issueKey = payload?.issueKey || payload?.context?.jira?.issueKey || context?.extension?.issue?.key || context?.jira?.issueKey;
  if (!issueKey) {
    return { error: 'Please specify a valid Jira issueKey (e.g., PROJ-1).' };
  }
  const result = await publishAuditComment(issueKey.trim().toUpperCase());
  return {
    status: 'POSTED',
    commentId: result.commentId,
    issueKey: result.report.issueKey,
    score: result.report.score,
    verdict: result.report.verdict
  };
}

// Jira Issue Updated Event Trigger
async function onIssueUpdated(event) {
  const issueKey = event?.issue?.key;
  if (!issueKey) return;
  try {
    await runIssueAudit(issueKey, true);
  } catch (err) {
    console.error(`ShipContext background audit failed for ${issueKey}:`, err.message);
  }
}

module.exports = {
  handler: resolver.getDefinitions(),
  rovoAnalyzeIssue,
  rovoFindRunbooks,
  rovoPostAudit,
  onIssueUpdated
};

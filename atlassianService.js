const api = require('@forge/api');
const { route, storage } = api;

const ISSUE_KEY_RE = /^[A-Z][A-Z0-9_]*-\d+$/;
const PROJECT_KEY_RE = /^[A-Z][A-Z0-9_]*$/;

function assertIssueKey(issueKey) {
  if (typeof issueKey !== 'string' || !ISSUE_KEY_RE.test(issueKey.trim().toUpperCase())) throw new Error('Invalid Jira issue key. Use a key such as PROJ-12.');
  return issueKey.trim().toUpperCase();
}

function assertProjectKey(projectKey) {
  if (typeof projectKey !== 'string' || !PROJECT_KEY_RE.test(projectKey.trim().toUpperCase())) throw new Error('Invalid Jira project key.');
  return projectKey.trim().toUpperCase();
}
const {
  evaluateReadiness,
  buildSearchKeywords,
  formatAuditCommentAdf
} = require('./readinessEngine');

async function fetchJiraIssue(issueKey) {
  issueKey = assertIssueKey(issueKey);
  const response = await api.asApp().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,description,status,priority,assignee,labels,components,issuelinks,project`,
    {
      headers: { Accept: 'application/json' }
    }
  );
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Failed to fetch Jira issue ${issueKey} (${response.status}): ${errText}`);
  }
  return response.json();
}

async function searchConfluenceContext(keywords) {
  if (!keywords || keywords.length === 0) return [];
  const safeKeywords = keywords.map((kw) => String(kw).toLowerCase().replace(/[^a-z0-9_-]/g, '')).filter(Boolean).slice(0, 4);
  if (safeKeywords.length === 0) return [];
  const cqlTerms = safeKeywords.map((kw) => `text ~ "${kw}"`).join(' OR ');
  const cql = `type = page AND (${cqlTerms}) ORDER BY lastmodified DESC`;

  try {
    const response = await api.asApp().requestConfluence(
      route`/wiki/rest/api/content/search?cql=${cql}&limit=4`,
      {
        headers: { Accept: 'application/json' }
      }
    );
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Confluence API returned ${response.status}: ${errText}`);
    }
    const data = await response.json();
    const baseUrl = data._links?.base || '';
    return (data.results || []).map((item) => ({
      id: item.id,
      title: item.title,
      spaceKey: item.space?.key || 'DOCS',
      url: item._links?.webui ? `${baseUrl}${item._links.webui}` : ''
    }));
  } catch (err) {
    throw new Error(`Confluence search unavailable: ${err.message || 'Check that Confluence is connected and the app has the required permissions.'}`);
  }
}

async function runIssueAudit(issueKey, persist = true) {
  issueKey = assertIssueKey(issueKey);
  const issue = await fetchJiraIssue(issueKey);
  const keywords = buildSearchKeywords(issue.fields?.summary, issue.fields?.labels);
  let confluenceDocs = [];
  let confluenceWarning = null;
  try { confluenceDocs = await searchConfluenceContext(keywords); }
  catch (err) { confluenceWarning = err.message || 'Confluence search is unavailable.'; }
  const report = evaluateReadiness(issue, confluenceDocs);
  report.confluenceWarning = confluenceWarning;

  if (persist) {
    await storage.set(`audit:${issueKey}`, report);
    const projectKey = issue.fields?.project?.key;
    if (projectKey) {
      const indexKey = `project-index:${projectKey}`;
      const existing = (await storage.get(indexKey)) || {};
      existing[issueKey] = {
        issueKey,
        summary: report.summary,
        score: report.score,
        verdict: report.verdict,
        verdictTone: report.verdictTone,
        assigneeName: report.assigneeName,
        statusName: report.statusName,
        priorityName: report.priorityName,
        blockerCount: report.unresolvedBlockers.length,
        docCount: report.confluenceDocs.length,
        confluenceWarning: report.confluenceWarning,
        evaluatedAt: report.evaluatedAt
      };
      await storage.set(indexKey, existing);
    }
  }

  return report;
}

async function fetchProjectReadinessBoard(projectKey) {
  projectKey = assertProjectKey(projectKey);
  const jql = `project = "${projectKey}" AND statusCategory != Done ORDER BY priority DESC, updated DESC`;
  const response = await api.asApp().requestJira(
    route`/rest/api/3/search/jql?jql=${jql}&maxResults=12&fields=summary,description,status,priority,assignee,labels,components,issuelinks,project`,
    {
      headers: { Accept: 'application/json' }
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    const cached = (await storage.get(`project-index:${projectKey}`)) || {};
    const cachedItems = Object.values(cached);
    if (cachedItems.length > 0) {
      return cachedItems.map((item) => ({ ...item, docCount: item.docCount || 0, isCached: true }));
    }
    throw new Error(`Unable to query Jira project ${projectKey} (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const issues = data.issues || [];
  const summaries = [];

  for (const issue of issues) {
    const keywords = buildSearchKeywords(issue.fields?.summary, issue.fields?.labels);
    let confluenceDocs = [];
    let confluenceWarning = null;
    try { confluenceDocs = await searchConfluenceContext(keywords); }
    catch (err) { confluenceWarning = err.message || 'Confluence search is unavailable.'; }
    const report = evaluateReadiness(issue, confluenceDocs);
    summaries.push({
      issueKey: report.issueKey,
      summary: report.summary,
      statusName: report.statusName,
      priorityName: report.priorityName,
      assigneeName: report.assigneeName,
      score: report.score,
      verdict: report.verdict,
      verdictTone: report.verdictTone,
      blockerCount: report.unresolvedBlockers.length,
      docCount: report.confluenceDocs.length,
      confluenceWarning,
      isCached: false,
      evaluatedAt: report.evaluatedAt
    });
  }

  return summaries;
}

async function publishAuditComment(issueKey) {
  issueKey = assertIssueKey(issueKey);
  const report = await runIssueAudit(issueKey, true);
  const body = formatAuditCommentAdf(report);

  const response = await api.asApp().requestJira(
    route`/rest/api/3/issue/${issueKey}/comment`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ body })
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Unable to post comment to ${issueKey}: ${errText}`);
  }

  const commentData = await response.json();
  return {
    commentId: commentData.id,
    report
  };
}

module.exports = {
  runIssueAudit,
  fetchProjectReadinessBoard,
  publishAuditComment,
  searchConfluenceContext
};

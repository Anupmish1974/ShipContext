const test = require('node:test');
const assert = require('node:assert/strict');
const {
  extractPlainText,
  evaluateBlockers,
  evaluateReadiness,
  buildSearchKeywords,
  formatAuditCommentAdf
} = require('../src/backend/readinessEngine');

test('extractPlainText extracts nested Atlassian Document Format text', () => {
  const adf = {
    type: 'doc',
    version: 1,
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'Acceptance Criteria: ' }]
      },
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'Rollback via feature flag enabled.' }]
      }
    ]
  };
  const result = extractPlainText(adf);
  assert.equal(result, 'Acceptance Criteria: Rollback via feature flag enabled.');
});

test('evaluateBlockers separates open blockers from done blockers', () => {
  const links = [
    {
      type: { inward: 'is blocked by', outward: 'blocks' },
      inwardIssue: {
        key: 'PROJ-10',
        fields: { summary: 'Database schema migration', status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } } }
      }
    },
    {
      type: { inward: 'is blocked by', outward: 'blocks' },
      inwardIssue: {
        key: 'PROJ-9',
        fields: { summary: 'API token setup', status: { name: 'Done', statusCategory: { key: 'done' } } }
      }
    }
  ];

  const { unresolvedBlockers, resolvedBlockers } = evaluateBlockers(links);
  assert.equal(unresolvedBlockers.length, 1);
  assert.equal(unresolvedBlockers[0].key, 'PROJ-10');
  assert.equal(resolvedBlockers.length, 1);
  assert.equal(resolvedBlockers[0].key, 'PROJ-9');
});

test('evaluateReadiness returns READY TO SHIP (100/100) for well-documented unblocked issue', () => {
  const issue = {
    key: 'PROJ-42',
    fields: {
      summary: 'OAuth2 token refresh worker',
      description: 'Acceptance Criteria: Given an expired token, when refresh runs, then a new token is issued. Rollback via feature flag oauth_refresh_v2 with Datadog monitoring alert.',
      status: { name: 'In Review' },
      priority: { name: 'High' },
      assignee: { displayName: 'Anoop Mishra' },
      labels: ['auth', 'security'],
      issuelinks: []
    }
  };
  const docs = [
    { id: '101', title: 'OAuth2 Deployment Runbook', spaceKey: 'ENG', url: 'https://example.atlassian.net/wiki/101' },
    { id: '102', title: 'ADR-014 Token Refresh Architecture', spaceKey: 'ARCH', url: 'https://example.atlassian.net/wiki/102' }
  ];

  const report = evaluateReadiness(issue, docs);
  assert.equal(report.score, 100);
  assert.equal(report.verdict, 'READY TO SHIP');
  assert.equal(report.verdictTone, 'success');
  assert.equal(report.recommendations.length, 0);
});

test('evaluateReadiness flags HIGH RISK when open blockers exist even with good docs', () => {
  const issue = {
    key: 'PROJ-55',
    fields: {
      summary: 'Billing webhook processor',
      description: 'Acceptance Criteria: Process Stripe invoice webhooks idempotently with rollback migration.',
      status: { name: 'In Progress' },
      assignee: { displayName: 'Anoop Mishra' },
      labels: ['billing'],
      issuelinks: [
        {
          type: { inward: 'is blocked by' },
          inwardIssue: {
            key: 'PROJ-50',
            fields: { summary: 'Stripe secret key rotation', status: { name: 'To Do', statusCategory: { key: 'new' } } }
          }
        }
      ]
    }
  };
  const docs = [
    { id: '201', title: 'Billing Runbook', spaceKey: 'OPS' },
    { id: '202', title: 'Webhook ADR', spaceKey: 'OPS' }
  ];

  const report = evaluateReadiness(issue, docs);
  assert.equal(report.unresolvedBlockers.length, 1);
  assert.equal(report.verdict, 'HIGH RISK — DO NOT SHIP');
  assert.equal(report.verdictTone, 'removed');
});

test('buildSearchKeywords filters stop words and extracts top domain keywords', () => {
  const keywords = buildSearchKeywords('Implement OAuth2 session caching for payment gateway', ['security', 'add']);
  assert.deepEqual(keywords, ['oauth2', 'session', 'caching', 'payment']);
});

test('formatAuditCommentAdf produces valid Atlassian Document Format payload', () => {
  const report = evaluateReadiness({ key: 'PROJ-1', fields: { summary: 'Initial setup' } }, []);
  const adf = formatAuditCommentAdf(report);
  assert.equal(adf.version, 1);
  assert.equal(adf.type, 'doc');
  assert.ok(Array.isArray(adf.content));
  assert.equal(adf.content[0].type, 'heading');
});


test('evaluateReadiness stays conservative when Confluence context is missing', () => {
  const issue = { key: 'PROJ-77', fields: { summary: 'Release deployment', description: 'Acceptance Criteria: deploy safely with rollback and monitoring.', assignee: { displayName: 'Release Owner' }, labels: ['release'], issuelinks: [] } };
  const report = evaluateReadiness(issue, []);
  assert.equal(report.gates.find((gate) => gate.id === 'confluence').score, 0);
  assert.notEqual(report.verdict, 'READY TO SHIP');
});

test('evaluateBlockers handles missing link metadata safely', () => {
  const result = evaluateBlockers([{}, { inwardIssue: { key: 'PROJ-8', fields: { status: { name: 'To Do', statusCategory: { key: 'new' } } } } }]);
  assert.deepEqual(result, { unresolvedBlockers: [], resolvedBlockers: [] });
});

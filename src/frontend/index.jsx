import React, { useEffect, useState, useCallback } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  ButtonGroup,
  DynamicTable,
  Heading,
  Inline,
  Link,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  useProductContext
} from '@forge/react';
import { invoke } from '@forge/bridge';

function gateAppearance(status) {
  if (status === 'PASS') return 'success';
  if (status === 'WARN') return 'moved';
  return 'removed';
}

function IssueReadinessPanel() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [banner, setBanner] = useState(null);
  const [error, setError] = useState(null);

  const loadAudit = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await invoke('getIssueReadiness');
      setReport(data);
    } catch (err) {
      setError(err.message || 'Failed to evaluate issue readiness.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  const handlePublishComment = async () => {
    setPosting(true);
    setBanner(null);
    try {
      const res = await invoke('postReadinessComment');
      setReport(res.report);
      setBanner(`Release readiness audit posted to ${res.report.issueKey} (Comment #${res.commentId}).`);
    } catch (err) {
      setError(err.message || 'Failed to post audit comment.');
    } finally {
      setPosting(false);
    }
  };

  if (loading) {
    return (
      <Box padding="space.200">
        <Inline space="space.100" alignBlock="center">
          <Spinner size="medium" />
          <Text>Analyzing Jira dependencies and Confluence runbooks...</Text>
        </Inline>
      </Box>
    );
  }

  if (error) {
    return (
      <SectionMessage appearance="error" title="ShipContext Audit Error">
        <Text>{error}</Text>
        <Button onClick={loadAudit}>Retry Scan</Button>
      </SectionMessage>
    );
  }

  if (!report) return null;

  return (
    <Box padding="space.150">
      <Stack space="space.200">
        {banner && (
          <SectionMessage appearance="confirmation" title="Audit Published">
            <Text>{banner}</Text>
          </SectionMessage>
        )}

        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.050">
            <Heading size="small">Ship Confidence Score: {report.score} / 100</Heading>
            <Text>Evaluated across Jira blockers, scope hygiene & Confluence context</Text>
          </Stack>
          <Lozenge appearance={report.verdictTone} isBold>
            {report.verdict}
          </Lozenge>
        </Inline>

        <ProgressBar
          ariaLabel="Ship confidence score"
          value={report.score / 100}
          appearance={report.verdictTone === 'success' ? 'success' : 'default'}
        />

        <Stack space="space.100">
          <Heading size="xsmall">Engineering Readiness Gates</Heading>
          {report.gates.map((gate) => (
            <Box key={gate.id} padding="space.100" backgroundColor="color.background.neutral">
              <Stack space="space.050">
                <Inline spread="space-between" alignBlock="center">
                  <Text weight="semibold">{gate.name}</Text>
                  <Inline space="space.100" alignBlock="center">
                    <Text>{gate.score}/{gate.maxScore} pts</Text>
                    <Lozenge appearance={gateAppearance(gate.status)}>{gate.status}</Lozenge>
                  </Inline>
                </Inline>
                <Text>{gate.detail}</Text>
              </Stack>
            </Box>
          ))}
        </Stack>

        {report.confluenceWarning && (
          <SectionMessage appearance="warning" title="Confluence context unavailable">
            <Text>{report.confluenceWarning} Jira checks are still available; connect Confluence and confirm app permissions to enable documentation matching.</Text>
          </SectionMessage>
        )}

        <Stack space="space.100">
          <Heading size="xsmall">Open Blocking Dependencies ({report.unresolvedBlockers.length})</Heading>
          {report.unresolvedBlockers.length === 0 ? (
            <Text>No unresolved blocking dependencies detected.</Text>
          ) : report.unresolvedBlockers.map((blocker) => (
            <SectionMessage key={blocker.key} appearance="error" title={`${blocker.key} — ${blocker.status}`}>
              <Text>{blocker.summary}</Text>
            </SectionMessage>
          ))}
        </Stack>

        {report.recommendations.length > 0 && (
          <Stack space="space.100">
            <Heading size="xsmall">Recommended Actions</Heading>
            {report.recommendations.map((recommendation, index) => (
              <Text key={`${index}-${recommendation}`}>• {recommendation}</Text>
            ))}
          </Stack>
        )}

        <Stack space="space.100">
          <Heading size="xsmall">Matched Confluence Runbooks & ADRs ({report.confluenceDocs.length})</Heading>
          {report.confluenceDocs.length === 0 ? (
            <Text>No linked Confluence runbooks matched this ticket yet.</Text>
          ) : (
            report.confluenceDocs.map((doc) => (
              <Inline key={doc.id} space="space.100" alignBlock="center">
                <Lozenge appearance="inprogress">{doc.spaceKey}</Lozenge>
                {doc.url ? (
                  <Link href={doc.url} openNewTab>{doc.title}</Link>
                ) : (
                  <Text>{doc.title}</Text>
                )}
              </Inline>
            ))
          )}
        </Stack>

        <ButtonGroup>
          <Button appearance="primary" onClick={handlePublishComment} isDisabled={posting}>
            {posting ? 'Publishing...' : 'Post Audit to Jira Comments'}
          </Button>
          <Button appearance="subtle" onClick={loadAudit} isDisabled={posting}>
            Re-scan Context
          </Button>
        </ButtonGroup>
      </Stack>
    </Box>
  );
}

function ProjectReleaseBoard() {
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await invoke('getProjectBoard');
      setBoard(data);
    } catch (err) {
      setError(err.message || 'Unable to load project readiness board.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  if (loading) {
    return (
      <Box padding="space.300">
        <Inline space="space.100" alignBlock="center">
          <Spinner size="large" />
          <Text>Scanning active project issues for release readiness...</Text>
        </Inline>
      </Box>
    );
  }

  if (error) {
    return (
      <Box padding="space.300">
        <SectionMessage appearance="error" title="Board Load Failed">
          <Text>{error}</Text>
          <Button onClick={loadBoard}>Reload Board</Button>
        </SectionMessage>
      </Box>
    );
  }

  if (!board) return null;

  const head = {
    cells: [
      { key: 'key', content: 'Issue' },
      { key: 'summary', content: 'Summary' },
      { key: 'assignee', content: 'Owner' },
      { key: 'score', content: 'Confidence' },
      { key: 'blockers', content: 'Open Blockers' },
      { key: 'docs', content: 'Confluence Docs' },
      { key: 'verdict', content: 'Release Verdict' }
    ]
  };

  const rows = board.items.map((item) => ({
    key: item.issueKey,
    cells: [
      { key: 'key', content: <Text weight="bold">{item.issueKey}</Text> },
      { key: 'summary', content: <Text>{item.summary}</Text> },
      { key: 'assignee', content: <Text>{item.assigneeName}</Text> },
      { key: 'score', content: <Text weight="semibold">{item.score}/100</Text> },
      { key: 'blockers', content: <Text>{item.blockerCount}</Text> },
      { key: 'docs', content: <Text>{item.docCount}</Text> },
      {
        key: 'verdict',
        content: (
          <Lozenge appearance={item.verdictTone} isBold>
            {item.verdict}
          </Lozenge>
        )
      }
    ]
  }));

  return (
    <Box padding="space.300">
      <Stack space="space.250">
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.050">
            <Heading size="large">ShipContext Release Board — {board.projectKey}</Heading>
            <Text>Cross-tool release confidence across active Jira issues and Confluence runbooks</Text>
          </Stack>
          <Button appearance="primary" onClick={loadBoard}>Refresh Release Audit</Button>
        </Inline>

        {board.hasCachedItems && (
          <SectionMessage appearance="warning" title="Showing last saved audit results">
            <Text>Jira could not return a fresh project search. Cached results are shown and may be out of date; retry after checking Jira access.</Text>
          </SectionMessage>
        )}

        <Inline space="space.200">
          <Box padding="space.150" backgroundColor="color.background.neutral">
            <Stack space="space.050">
              <Text>Active Issues Audited</Text>
              <Heading size="medium">{board.total}</Heading>
            </Stack>
          </Box>
          <Box padding="space.150" backgroundColor="color.background.neutral">
            <Stack space="space.050">
              <Text>Average Ship Score</Text>
              <Heading size="medium">{board.avgScore} / 100</Heading>
            </Stack>
          </Box>
          <Box padding="space.150" backgroundColor="color.background.neutral">
            <Stack space="space.050">
              <Text>Ready To Ship</Text>
              <Heading size="medium">{board.readyCount}</Heading>
            </Stack>
          </Box>
          <Box padding="space.150" backgroundColor="color.background.neutral">
            <Stack space="space.050">
              <Text>Blocked Issues</Text>
              <Heading size="medium">{board.blockedCount}</Heading>
            </Stack>
          </Box>
        </Inline>

        {rows.length === 0 ? (
          <SectionMessage appearance="information" title="No Active Issues Found">
            <Text>All issues in {board.projectKey} are marked Done, or no issues exist yet.</Text>
          </SectionMessage>
        ) : (
          <DynamicTable head={head} rows={rows} />
        )}
      </Stack>
    </Box>
  );
}

function App() {
  const context = useProductContext();
  if (!context) {
    return (
      <Box padding="space.200">
        <Spinner size="medium" />
      </Box>
    );
  }

  const moduleKey = context.moduleKey || '';
  if (moduleKey.includes('project-dashboard')) {
    return <ProjectReleaseBoard />;
  }
  return <IssueReadinessPanel />;
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

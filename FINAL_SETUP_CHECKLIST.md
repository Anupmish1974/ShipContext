# ShipContext — Final Setup & Submission Checklist

## What is included

- Jira issue readiness panel with five weighted release gates.
- Jira project release board (up to 12 active issues per refresh).
- Confluence runbook / ADR search when the optional Confluence app is connected.
- Rovo Release Advisor with three Forge actions.
- Jira issue-updated trigger and Forge Storage caching.
- Unit tests, Devpost submission text, and a sub-five-minute demo script.

## Important: no third-party API key is required

ShipContext uses Forge's authenticated Jira and Confluence APIs. It does not require a Gemini, OpenAI, Twilio, or other external API key. It does require an Atlassian account, an Atlassian Cloud development site, and site-admin access to install the app. Jira is required; Confluence is optional but needed for cross-tool documentation search.

## Windows PowerShell setup

Run these commands from the extracted `shipcontext-forge` folder:

```powershell
node --version
npm.cmd install
npm.cmd test
npm.cmd install --global @forge/cli@latest
forge --version
forge login
forge register
forge lint
forge deploy --environment production
forge install --environment production
```

`forge register` creates the real Forge app identity and updates the placeholder `app.id` in `manifest.yml`. Do not manually invent an app ID. If the CLI says the app is already registered, keep the existing real ID and continue.

## Atlassian setup

1. Create or use an Atlassian Cloud development site where you are a site administrator.
2. Install ShipContext into Jira (Jira is the required app in `manifest.yml`).
3. To enable Confluence search, connect the same site's Confluence app as the optional app for ShipContext and approve the requested Confluence scopes.
4. Open a Jira issue where your user has permission to edit it. Open **ShipContext Readiness** and verify the five gates, blocker details, documentation results / warning, and recommendations.
5. Use **Post Audit to Jira Comments** and verify that the comment appears on the issue.
6. Open the Jira project's **ShipContext Release Board** and verify its issue table and summary metrics.
7. Open Rovo Chat and select **ShipContext Release Advisor**. Test `Check release readiness for <ISSUE-KEY>` and `Find Confluence deployment runbooks for <topic>`.
8. Edit a Jira issue and confirm the event trigger completes without errors in Forge logs.

## Generate the judge installation link

1. Deploy the app to the production environment.
2. Open the app in [Atlassian Developer Console](https://developer.atlassian.com/console/myapps/).
3. Open **Distribution**, choose **Sharing**, complete the app details, and save.
4. Select the Atlassian apps supported by the app (Jira required; Confluence optional for this app).
5. Copy the generated installation link. Test it using a separate admin account / private browser session if available.
6. Put the real installation link in the Devpost submission. A local project folder or GitHub link is not a substitute for this required install link.

## Demo video

- Record the actual deployed app, not mock screens.
- Keep the video under five minutes; the included script targets about 3 minutes 30 seconds.
- Upload to YouTube and set visibility to **Public**.
- Paste the public YouTube URL into Devpost.
- Do not use copyrighted music or unlicensed third-party media.

## Final Devpost fields

Use `DEVPOST_SUBMISSION.md` for the project name, elevator pitch, description, category, bonus prize explanation, and judge test instructions. Select **Apps for Software Teams** and **Best Agents - Rovo/Assignable agents** only after verifying the Rovo agent and actions are deployed and visible.

## Honest completion status

The source package has passed its local Node.js unit tests and JavaScript syntax checks for the backend files. The Forge CLI lint, cloud deployment, installation, optional Confluence connection, Rovo availability, production installation link, and live demo still require the owner's Atlassian login and site. Do not claim those cloud steps are complete until you have personally verified them.

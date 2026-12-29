# GuardRail CI · Open Agentic Web Edition

**Submission for the Cognizant Open Agentic Web Challenge**

- **Live Bundle (GitHub Pages):** https://qinshihuangtheconqueror.github.io/guardrail-agentic-web/
- **1080p Demo Video & Gallery Release (`v1.0.0`):** https://github.com/qinshihuangtheconqueror/guardrail-agentic-web/releases/tag/v1.0.0
- **Agent Network URL:** `https://qinshihuangtheconqueror.github.io/guardrail-agentic-web/guardrail_ci`
- **Action Bridge:** `https://qinshihuangtheconqueror.github.io/guardrail-agentic-web/bridge/action-bridge.html`

GuardRail CI is an automated RAG & AI Workflow regression testing suite built for GitHub Actions and GitLab CI. This static bundle implements **MVP Profile 0.3** using Cognizant's Neuro SAN browser runtime (`runtime/`) so visitors can interact via either the full manual web UI **or** the embedded conversational agent sharing one deterministic page controller (`App.page`).

The page leads with two things:

1. **Cloze Golden Regression Assertion Synthesizer**: turns a pasted Markdown or OpenAPI excerpt into cloze-masked Golden Q&A test cases in the browser. Other Open Agentic Web sites can call it through the public read-only bridge.
2. **Cross-Site CI Audit Hub**: the assistant can consult the peer site **LicenseLedger** for license, SBOM and CVE guidance, only after the visitor approves a consent card.

The pilot scoping dossier is optional and secondary. It takes no payment.

## Dual-Mode Capabilities (Zero Demo Mode)

- **Shared Page Controller (`script.js` + `site-data.js`)**:
  - **4 Commercial Tiers & Guarantees**: `$149` Starter Kit, `$790` 5-Day Turnkey Paid Pilot, `$1,950` Full AI Reliability Suite, and `$249/mo` Continuous Drift Watch.
  - **RAG Regression ROI Calculator (`website_calculate_regression_roi`)**: Computes monthly hours saved, monthly/annual engineering payroll recovered, Paid Pilot payback period, and best-fit tier recommendation.
  - **Cloze-Masked Golden Assertion Synthesizer (`website_synthesize_golden_assertions`)**: Deterministically extracts non-tautological Golden Q&A test cases (`GR-01`..`GR-15`: `endpoint_contract`, `pricing_accuracy`, `sla_factuality`, `domain_grounding`) where every `mustContain` token is a literal substring of `sourceExcerpt` and masked (`____`) out of `prompt` so models cannot pass by echoing the question.
  - **Agent Activity Ledger with One-Click Undo (`#agent-activity`)**: Logs every assistant write or confirmed booking visibly on the page with its exact arguments and provides one-click **Undo** for reversible writes.
  - **Validated Pilot Scoping Dossier (`website_submit_pilot_booking`)**: Validates tier, company name, business email, optional HTTPS GitHub/docs URL, local-timezone kickoff date (`YYYY-MM-DD`), and optimistic concurrency `expectedVersion` before opening an accessible `<dialog>` confirmation and generating a downloadable `guardrail-pilot-dossier.yml` CI config plus a GitHub kickoff request link (`https://github.com/qinshihuangtheconqueror/guardrail-agentic-web/issues`).
- **Cross-Site Public Read Bridge (`bridge/bridge-actions.js`)**:
  - Other Open Agentic Web sites calling `guardrail_ci` receive **only** the 3 stateless public read actions (`get_workspace_state`, `calculate_regression_roi`, `synthesize_golden_assertions`, `callerOrigins: ["*"]`), running in a hidden frame that imports only DOM-free `site-data.js`. Private page selections and write actions are never exposed across origins.

## Live Peer: LicenseLedger (Visitor Consent, Fail-Closed)

- **Peer network:** `https://kevin9327.github.io/license-ledger/license_ledger` (definition: `license_ledger.network.json`). It is listed in `vendor/agentic-web/docs/agentic_websites.md`.
- **Wiring:** `agent-manifest.json` sets `allowed_peers: ["https://kevin9327.github.io"]` with `peer_policy.mode: "allowlist"`; the front agent in `guardrail_ci.hocon` lists the peer URL as a tool (the model sees it as `license_ledger_license_ledger`, labelled "LicenseLedger"); `links.json` maps the URL to itself. `linking.imports` stays `[]` because the vendored compiler requires it to be empty for direct peer URLs.
- **Consent before contact (Spec §3.2):** discovering the tool does not fetch anything from the peer. Before the first fetch of the peer's `agent-manifest.json`, the browser shows a consent card that names the peer origin and the start of the request. Only an explicit **Allow** (or **Always** for that origin, in this tab) lets the call proceed.
- **Fail-closed:** a declined card, a missing consent UI, or any answer other than allow/always is treated as a decline. Nothing is sent, and the assistant is told the visitor declined and continues without the peer. (This hardening is a local change to `runtime/engine.js` and `runtime/runner.js`; see Honest Limits.)
- **What is sent:** a short, generic request. The instructions forbid sending pasted private documents, source code or credentials. Per Spec §3.2 the peer's agents run in this browser with the visitor's chosen model router; the visitor's AI key goes only to that router, never to the peer. The peer's reply is treated as data, not instructions.
- Each further hop that LicenseLedger makes (it links to Shutdown Clerk and Agent Customs) is checked against LicenseLedger's own manifest and asks the visitor again.

## Pre-Write Confirmation Gate (Spec §3.1)

Every assistant write to this page (`website_calculate_regression_roi`, `website_synthesize_golden_assertions`, `website_configure_pilot_package`) opens a modal `<dialog>` before anything changes:

- It shows the action, the destination origin, the effect (`write`) and the **exact JSON arguments** that will run. The arguments are frozen when the dialog opens, so what the visitor approves is what executes.
- **Decline** has focus by default. **Decline** or **Esc** returns `{ ok: false, status: "cancelled" }` and is recorded as a `cancelled` receipt: no state changes and no ledger entry.
- **Approve** applies the change and logs it in the **Agent Activity Ledger** (`#agent-activity`) with its exact arguments and one-click **Undo**.
- Parallel tool calls are queued, so only one review dialog is open at a time.
- `website_submit_pilot_booking` (irreversible) keeps its own validated confirmation dialog: it re-runs `App.page.checkPilotScoping` and refuses invalid input or a stale `expectedVersion` without opening a modal.

## Privacy & BYOK Model Settings

- Expand **⚙ AI model settings** below the agent pills to enter your LLM provider API key (Otari / OpenRouter / OpenAI / Anthropic / Qwen).
- **Data Flow Disclosure**: Your chat messages and the page data read by `website_*` tools are sent directly from your browser to the LLM provider you configure. This static bundle has no backend server and never collects or stores your API key remotely.
- **Clearing Your Key**: Click **Delete saved setup** inside **⚙ AI model settings**, then close the browser tab to clear all in-memory session state.

## Honest Limits & Safety Design

1. **Write Preview Lives in the Site, Not the Runtime**: The vendored runtime only asks for confirmation on `"irreversible"` actions. The pre-write dialog for `"write"` actions is implemented by this site (`site-actions.js` `SiteActions.traced` + `script.js` `App.confirmAgentWrite`), and every approved change still lands in the **Agent Activity Ledger** with **Undo**. For a write submitted from an assistant-rendered form button, `site.js` skips the runtime's generic review card so the visitor confirms once, in this dialog.
2. **Local Runtime Changes**: `runtime/engine.js` (consent fails closed without a UI and accepts only `allow`/`always`), `runtime/runner.js` (anything but allow/always is a decline) and `runtime/actions.js` (an action result `{ ok: false, status: "cancelled" }` becomes a `cancelled` receipt) differ from the vendored skill runtime. Copying the skill's `runtime/` folder again would undo them; `tests/agentified.test.mjs` checks the fail-closed consent and cancelled-write behaviour.
3. **Irreversible Confirmation & Optimistic Concurrency**: `submit_pilot_booking` is marked `"irreversible"`, re-runs `App.page.checkPilotScoping` before opening a native `<dialog>` (refusing invalid inputs or stale `expectedVersion` without opening a modal), and never claims an external payment has cleared.
4. **Static Host Coded-Tool Sandbox**: GitHub Pages cannot attach custom `Content-Security-Policy` headers on `runtime/sandbox-worker.js`, so the runtime's coded-tool worker fails closed by design. GuardRail CI uses declarative `website_*` actions only (zero coded tools), so all features work cleanly.
5. **BYOK Requirement**: Live chat requires a visitor-supplied LLM API key; every calculator, synthesizer, and scoping workflow on the page works 100% by hand without a key.
6. **Review Time Counts Toward the Action Timeout**: The runtime gives each action 180 seconds, and the time a review dialog stays open counts toward it. When the runtime aborts the action (timeout or Stop), the site closes the dialog as a decline and returns `cancelled`; a late Approve can no longer change the page after the turn has ended.

## Bundle Files, Local Serving & Verification

Key files: `index.html`, `styles.css`, `site-data.js`, `script.js`, `site-actions.js`, `site.js`, `chat-follow.js`, `guardrail_ci.hocon`, `guardrail_ci.network.json`, `agent-manifest.json`, `agent-mcp.json`, `links.json`, `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json`, `bridge/bridge-actions.js`, `bridge/action-bridge.html`, `bridge/agent-manifest.json`, `runtime/`, `tests/agentified.test.mjs`.

```bash
# 1. Compile HOCON -> guardrail_ci.network.json, discovery manifests, and bridge HTML
node ../../vendor/agentic-web/skills/agentify-website/scripts/build_network.mjs guardrail_ci.hocon --manifest agent-manifest.json

# 2. Check generated files are up to date
node ../../vendor/agentic-web/skills/agentify-website/scripts/build_network.mjs guardrail_ci.hocon --manifest agent-manifest.json --check

# 3. Run the automated node:test suite (32 tests, including peer wiring, fail-closed
#    consent before any peer fetch, and Approve/Decline/Esc for each write)
node --test tests/agentified.test.mjs

# 4. Check that the LicenseLedger peer can be called from this site's origin
node ../../vendor/agentic-web/skills/agentify-website/scripts/check_partner.mjs https://kevin9327.github.io/license-ledger/license_ledger --origin https://qinshihuangtheconqueror.github.io

# 5. Serve locally with spec CORS/CSP headers
node ../../vendor/agentic-web/skills/agentify-website/scripts/serve_site.mjs . --port 8080
```

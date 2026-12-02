# GuardRail CI · Open Agentic Web Edition

**Submission for the Cognizant Open Agentic Web Challenge**

- **Live Bundle (GitHub Pages):** https://qinshihuangtheconqueror.github.io/guardrail-agentic-web/
- **1080p Demo Video & Gallery Release (`v1.0.0`):** https://github.com/qinshihuangtheconqueror/guardrail-agentic-web/releases/tag/v1.0.0
- **Agent Network URL:** `https://qinshihuangtheconqueror.github.io/guardrail-agentic-web/guardrail_ci`
- **Action Bridge:** `https://qinshihuangtheconqueror.github.io/guardrail-agentic-web/bridge/action-bridge.html`

GuardRail CI is an automated RAG & AI Workflow regression testing suite built for GitHub Actions and GitLab CI. This static bundle implements **MVP Profile 0.3** using Cognizant's Neuro SAN browser runtime (`runtime/`) so visitors can interact via either the full manual web UI **or** the embedded conversational agent sharing one deterministic page controller (`App.page`).

## Dual-Mode Capabilities (Zero Demo Mode)

- **Shared Page Controller (`script.js` + `site-data.js`)**:
  - **4 Commercial Tiers & Guarantees**: `$149` Starter Kit, `$790` 5-Day Turnkey Paid Pilot, `$1,950` Full AI Reliability Suite, and `$249/mo` Continuous Drift Watch.
  - **RAG Regression ROI Calculator (`website_calculate_regression_roi`)**: Computes monthly hours saved, monthly/annual engineering payroll recovered, Paid Pilot payback period, and best-fit tier recommendation.
  - **Cloze-Masked Golden Assertion Synthesizer (`website_synthesize_golden_assertions`)**: Deterministically extracts non-tautological Golden Q&A test cases (`GR-01`..`GR-15`: `endpoint_contract`, `pricing_accuracy`, `sla_factuality`, `domain_grounding`) where every `mustContain` token is a literal substring of `sourceExcerpt` and masked (`____`) out of `prompt` so models cannot pass by echoing the question.
  - **Agent Activity Ledger with One-Click Undo (`#agent-activity`)**: Logs every assistant write or confirmed booking visibly on the page with its exact arguments and provides one-click **Undo** for reversible writes.
  - **Validated Pilot Scoping Dossier (`website_submit_pilot_booking`)**: Validates tier, company name, business email, optional HTTPS GitHub/docs URL, local-timezone kickoff date (`YYYY-MM-DD`), and optimistic concurrency `expectedVersion` before opening an accessible `<dialog>` confirmation and generating a downloadable `guardrail-pilot-dossier.yml` CI config plus a GitHub kickoff request link (`https://github.com/qinshihuangtheconqueror/guardrail-agentic-web/issues`).
- **Cross-Site Public Read Bridge (`bridge/bridge-actions.js`)**:
  - Other Open Agentic Web sites calling `guardrail_ci` receive **only** the 3 stateless public read actions (`get_workspace_state`, `calculate_regression_roi`, `synthesize_golden_assertions`, `callerOrigins: ["*"]`), running in a hidden frame that imports only DOM-free `site-data.js`. Private page selections and write actions are never exposed across origins.

## Privacy & BYOK Model Settings

- Expand **⚙ AI model settings** below the agent pills to enter your LLM provider API key (Otari / OpenRouter / OpenAI / Anthropic / Qwen).
- **Data Flow Disclosure**: Your chat messages and the page data read by `website_*` tools are sent directly from your browser to the LLM provider you configure. This static bundle has no backend server and never collects or stores your API key remotely.
- **Clearing Your Key**: Click **Delete saved setup** inside **⚙ AI model settings**, then close the browser tab to clear all in-memory session state.

## Honest Limits & Safety Design

1. **Unpreviewed Runtime Writes + Page-Level Undo Mitigation**: The current browser runtime executes `"write"` actions without a pre-execution preview dialog (a known gap relative to MVP Profile 0.3 §3.1). To keep every change transparent and reversible, GuardRail CI renders a live **Agent Activity Ledger** (`#agent-activity`) above the chat with exact call arguments and one-click **Undo**.
2. **Irreversible Confirmation & Optimistic Concurrency**: `submit_pilot_booking` is marked `"irreversible"`, re-runs `App.page.checkPilotScoping` before opening a native `<dialog>` (refusing invalid inputs or stale `expectedVersion` without opening a modal), and never claims an external payment has cleared.
3. **Static Host Coded-Tool Sandbox**: GitHub Pages cannot attach custom `Content-Security-Policy` headers on `runtime/sandbox-worker.js`, so the runtime's coded-tool worker fails closed by design. GuardRail CI uses declarative `website_*` actions only (zero coded tools), so all features work cleanly.
4. **BYOK Requirement**: Live chat requires a visitor-supplied LLM API key; every calculator, synthesizer, and scoping workflow on the page works 100% by hand without a key.

## Bundle Files, Local Serving & Verification

Key files: `index.html`, `styles.css`, `site-data.js`, `script.js`, `site-actions.js`, `site.js`, `chat-follow.js`, `guardrail_ci.hocon`, `guardrail_ci.network.json`, `agent-manifest.json`, `agent-mcp.json`, `links.json`, `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json`, `bridge/bridge-actions.js`, `bridge/action-bridge.html`, `bridge/agent-manifest.json`, `runtime/`, `tests/agentified.test.mjs`.

```bash
# 1. Compile HOCON -> guardrail_ci.network.json, discovery manifests, and bridge HTML
node ../../vendor/agentic-web/skills/agentify-website/scripts/build_network.mjs guardrail_ci.hocon --manifest agent-manifest.json

# 2. Check generated files are up to date
node ../../vendor/agentic-web/skills/agentify-website/scripts/build_network.mjs guardrail_ci.hocon --manifest agent-manifest.json --check

# 3. Run automated node:test suite (quote the glob on POSIX shells & Node 22)
node --test "tests/*.test.mjs"

# 4. Serve locally with spec CORS/CSP headers
node ../../vendor/agentic-web/skills/agentify-website/scripts/serve_site.mjs . --port 8080
```

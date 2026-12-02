# GuardRail CI · Open Agentic Web Edition

**Submission for the Cognizant Open Agentic Web Challenge**

GuardRail CI is an automated RAG & AI Workflow regression testing suite built for GitHub Actions and GitLab CI. This static bundle implements **MVP Profile 0.3** using Cognizant's Neuro SAN browser runtime (`runtime/`) so visitors can interact via either the full manual web UI **or** the embedded conversational agent sharing one deterministic page controller (`App.page`).

## What Works Live (Real Domain Functionality, Zero Demo Mode)

- **Shared Page Controller (`script.js` + `site-data.js`)**:
  - **4 Commercial Tiers & Guarantees**: `$149` Starter Kit, `$790` 5-Day Turnkey Paid Pilot, `$1,950` Full AI Reliability Suite, and `$249/mo` Continuous Drift Watch.
  - **RAG Regression ROI Calculator**: Computes monthly hours saved, monthly/annual engineering payroll recovered, Paid Pilot payback period, and best-fit tier recommendation.
  - **Golden Assertion Synthesizer**: Deterministically extracts structured Golden Q&A test cases (`GR-01`..`GR-15`, `endpoint_contract`, `pricing_accuracy`, `sla_factuality`, `domain_grounding`) directly in-browser from pasted Markdown docs or OpenAPI excerpts.
  - **Pilot Scoping Dossier & PayPal Checkout Handoff**: Validates tier, company name, business email, optional GitHub/Docs HTTPS URL, optional non-past kickoff date (`YYYY-MM-DD`), and optimistic concurrency `expectedVersion` before presenting an accessible visitor confirmation dialog and linking to the live PayPal Business Orders v2 storefront (`https://qinshihuangtheconqueror.github.io/guardrail-ci/guardrail-ci/`).
- **Agent Tools (`site-actions.js`)**:
  - `website_get_workspace_state` (`read`)
  - `website_calculate_regression_roi` (`write`)
  - `website_synthesize_golden_assertions` (`write`)
  - `website_configure_pilot_package` (`write`)
  - `website_submit_pilot_booking` (`irreversible`, gated by custom `AssistantMount.DIALOGS` review dialog)
- **Public Read-Only Action Bridge (`bridge/bridge-actions.js`)**:
  - Exposes `get_workspace_state`, `calculate_regression_roi`, and `synthesize_golden_assertions` to peer Open Agentic Web sites (`callerOrigins: ["*"]`), importing only DOM-free `site-data.js`.

## Using the Assistant (BYOK)

Expand **⚙ AI model settings** below the agent pills to add your API key (for example an OpenRouter / OpenAI / Anthropic / Qwen / Otari key). All LLM requests run directly from your browser using your chosen provider; no credentials are stored on any server.

## Build, Discovery Generation & Tests

```bash
# 1. Compile HOCON -> guardrail_ci.network.json, discovery manifests, and bridge HTML
node ../../vendor/agentic-web/skills/agentify-website/scripts/build_network.mjs guardrail_ci.hocon --manifest agent-manifest.json

# 2. Verify build invariants without modifying files
node ../../vendor/agentic-web/skills/agentify-website/scripts/build_network.mjs guardrail_ci.hocon --manifest agent-manifest.json --check

# 3. Run automated node:test suite (UI controller, actions, bridge, review dialog, CALL_BUDGET)
node --test tests/*.test.mjs
```

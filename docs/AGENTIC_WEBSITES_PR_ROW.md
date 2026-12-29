# Row for `docs/agentic_websites.md`

Append this row to the table in `vendor/agentic-web/docs/agentic_websites.md`. It uses the
table's columns: URL | Name | Description | DevPost Team | Agent URL.

```markdown
|https://qinshihuangtheconqueror.github.io/guardrail-agentic-web/|GuardRail CI (Open Agentic Web Edition)| Turns pasted Markdown or OpenAPI docs into cloze-masked golden regression assertions for RAG and LLM CI, in the browser, so a model cannot pass by echoing the question. Asks LicenseLedger for license, SBOM and CVE guidance only after a consent card, shows the exact arguments before any change to its page (Decline is the default) and keeps an Undo ledger. Callable by peers: its bridge shares three read-only actions (facts, ROI and assertion synthesis) with every site.| Huy Le Hoang | [Link](https://qinshihuangtheconqueror.github.io/guardrail-agentic-web/guardrail_ci.network.json) |
```

**PR title:** Add GuardRail CI (Open Agentic Web Edition) to the agentic websites list

**PR description:** Adds GuardRail CI, a peer-callable cloze golden-assertion synthesizer for RAG/LLM CI that consults LicenseLedger after visitor consent and confirms every page write with exact arguments.

## Notes

- Both URLs come from `README.md` and returned HTTP 200 on 2026-12-29. The deployed site
  still serves the last pushed commit (no peer, no write dialog) until the 2026-12-29
  changes are committed and pushed. Open the PR after that.
- DevPost Team is `-` because the repository does not name a DevPost team. Replace it if
  you have one.

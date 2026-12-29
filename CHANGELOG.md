# Changelog

All notable changes to GuardRail CI · Open Agentic Web Edition are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Dates are
commit dates from `git log --date=short` (UTC+7). The git history has no commit dated
2026-12-01, so there is no entry for that day.

## [1.1.0] - 2026-12-29

### Added

- Live peer **LicenseLedger** (`https://kevin9327.github.io/license-ledger/license_ledger`)
  for license, SBOM and CVE guidance. It is wired into `agent-manifest.json`
  (`allowed_peers: ["https://kevin9327.github.io"]`, `peer_policy.mode: "allowlist"`),
  `links.json` and `guardrail_ci.hocon` (partner tool `license_ledger_license_ledger`,
  labelled "LicenseLedger", with consent instructions). `guardrail_ci.network.json` was
  recompiled.
- A pre-execution confirmation `<dialog>` before every assistant write
  (`calculate_regression_roi`, `synthesize_golden_assertions`, `configure_pilot_package`).
  It shows the action, origin and exact JSON arguments, with **Decline** focused by default.
  Decline or Esc returns `{ ok: false, status: "cancelled" }` and changes nothing. Approve
  applies the change and logs an Undo entry in `#agent-activity`. Parallel writes are
  reviewed one at a time. If the runtime aborts the action (timeout or Stop), the dialog
  closes as a decline, so a late Approve cannot change the page. A write submitted from
  an assistant-rendered form is confirmed once, in this dialog, not twice.
- Tests for peer wiring, consent before any peer fetch, concurrent write reviews, and
  Approve/Decline/Esc for each write, and an aborted review (33 tests in total).
- Page copy now leads with the peer-callable Cloze Golden Regression Assertion Synthesizer
  and a new **Cross-Site CI Audit Hub** section. The pilot scoping dossier is marked
  optional.
- `docs/AGENTIC_WEBSITES_PR_ROW.md` with the row for the public list of agentic websites.

### Changed

- `runtime/engine.js`: peer consent fails closed. With no consent UI, or any answer other
  than allow/always, the peer is not contacted.
- `runtime/runner.js`: anything other than allow/always counts as a decline.
- `runtime/actions.js`: an action result `{ ok: false, status: "cancelled" }` is recorded
  as a `cancelled` receipt.
- `site.js`: `openDialog` returns the dialog it opens and sets `aria-describedby`, so the
  booking dialog gets a description too.
- README: replaced the old "writes run without a preview" limit with the consent flow,
  the pre-write gate and the verification commands.

## [1.0.0] - 2026-12-02

### Fixed

- Added the root MIT `LICENSE`, removed a broken external checkout link, and exported
  `guardrail-pilot-dossier.yml` locally (`486fc1f`).

### Changed

- Scoped Undo, an accessible Agent Activity Ledger region, and a 20/20 test suite
  (`8fc21bb`, labelled v1.0.0 in its commit message; there is no local git tag).

### Added

- Cloze Golden Assertion Synthesizer, Agent Activity Ledger with Undo, and MVP Profile 0.3
  HOCON conformance (`32d9b62`, "v2" in the commit message).
- First GuardRail CI Open Agentic Web MVP Profile 0.3 bundle (`de95d21`).

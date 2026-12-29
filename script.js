import { SiteData } from "./site-data.js";

/**
 * Shared page controller for GuardRail CI.
 *
 * Both manual UI handlers on index.html and assistant actions in site-actions.js call the
 * same validation, ROI math, cloze assertion synthesis, configuration, and booking methods
 * on App.page, keeping page state, DOM inputs, and agent state identical.
 */
export class App {
  static page = null;
  static CATALOG = SiteData.TIERS;

  constructor() {
    this.selectedTierId = "paid_pilot";
    this.version = 0;
    this.roiResult = SiteData.calculateRoi({
      monthlyPrs: SiteData.DEFAULT_PR_COUNT,
      hourlyCostUsd: SiteData.DEFAULT_HOURLY_RATE,
      minutesSavedPerPr: SiteData.DEFAULT_MINUTES_SAVED,
    });
    this.synthesisResult = SiteData.synthesizeAssertions({
      domainName: "GuardRail CI Docs",
      specText: SiteData.DEFAULT_SPEC,
      maxCases: 5,
    });
    this.latestDossier = null;
    this.activityItems = [];
  }

  dom(id) {
    return typeof document !== "undefined" ? document.getElementById(id) : null;
  }

  catalogIds() {
    return SiteData.tierIds();
  }

  mount() {
    const dateEl = this.dom("target-date");
    if (dateEl) {
      dateEl.min = SiteData.todayLocal().iso;
    }

    this.renderTiers();
    this.renderRoi();
    this.renderAssertions();
    this.renderSelectedTier();

    this.dom("btn-calc-roi")?.addEventListener("click", () => {
      const rawPrs = this.dom("roi-prs")?.value;
      const rawRate = this.dom("roi-rate")?.value;
      const rawMins = this.dom("roi-mins")?.value;
      const prs = rawPrs !== undefined && rawPrs !== "" ? Number(rawPrs) : SiteData.DEFAULT_PR_COUNT;
      const rate = rawRate !== undefined && rawRate !== "" ? Number(rawRate) : SiteData.DEFAULT_HOURLY_RATE;
      const mins = rawMins !== undefined && rawMins !== "" ? Number(rawMins) : SiteData.DEFAULT_MINUTES_SAVED;
      const result = this.calculateRoi({
        monthlyPrs: prs,
        hourlyCostUsd: rate,
        minutesSavedPerPr: mins,
      });
      if (!result.ok) {
        this.showError("roi-error", result.reason);
      }
    });

    this.dom("btn-synthesize")?.addEventListener("click", () => {
      const rawDomain = this.dom("synth-domain")?.value;
      const rawSpec = this.dom("synth-spec")?.value;
      const rawCount = this.dom("synth-count")?.value;
      const domainName = rawDomain ? rawDomain : "GuardRail CI Docs";
      const specText = rawSpec ? rawSpec : SiteData.DEFAULT_SPEC;
      const maxCases = rawCount !== undefined && rawCount !== "" ? Number(rawCount) : 5;
      const result = this.synthesizeAssertions({ domainName, specText, maxCases });
      if (!result.ok) {
        this.showError("synth-error", result.reason);
      }
    });

    this.dom("pilot-tier")?.addEventListener("change", (event) => {
      const result = this.configurePilotPackage({ tierId: event.target.value });
      if (!result.ok) {
        this.showError("pilot-error", result.reason);
      }
    });

    this.dom("pilot-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = this.submitPilotBooking({
        tierId: this.dom("pilot-tier")?.value || this.selectedTierId,
        companyName: this.dom("company-name")?.value ?? "",
        workEmail: this.dom("work-email")?.value ?? "",
        repoUrl: this.dom("repo-url")?.value ?? "",
        targetDate: this.dom("target-date")?.value ?? "",
        notes: this.dom("booking-notes")?.value ?? "",
        expectedVersion: this.version,
      });
      if (!result.ok) {
        this.showError("pilot-error", result.reason);
        this.focusField(result.field);
        return;
      }
      const conf = this.dom("dossier-confirmation");
      conf?.focus();
      conf?.scrollIntoView?.({ block: "start" });
    });
  }

  showError(id, message) {
    const errorEl = this.dom(id);
    if (!errorEl) {
      return;
    }
    if (message) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    } else {
      errorEl.textContent = "";
      errorEl.hidden = true;
    }
  }

  focusField(field) {
    const map = {
      tierId: "pilot-tier",
      companyName: "company-name",
      workEmail: "work-email",
      repoUrl: "repo-url",
      targetDate: "target-date",
      notes: "booking-notes",
    };
    const targetId = map[field];
    if (targetId) {
      this.dom(targetId)?.focus();
    }
  }

  /**
   * Capture reversible workspace state before an assistant write so the visitor can undo it
   * in one click from the Agent Activity Ledger.
   *
   * :return: Snapshot object.
   */
  snapshotForUndo() {
    return {
      selectedTierId: this.selectedTierId,
      roiResult: { ...this.roiResult },
      synthesisResult: {
        ...this.synthesisResult,
        assertions: this.synthesisResult.assertions.map((item) => ({ ...item })),
      },
      rawSpecText: this.dom("synth-spec")?.value ?? SiteData.DEFAULT_SPEC,
    };
  }

  async confirmAgentWrite(action, args, signal) {
    if (signal?.aborted) {
      return false;
    }
    // Load after startup: site.js itself waits for the action module while booting.
    const { AssistantMount } = await import("./site.js");
    const descriptions = {
      calculate_regression_roi: "Update the ROI calculator",
      synthesize_golden_assertions: "Replace the Golden Q&A assertions",
      configure_pilot_package: "Change the selected pilot package",
    };
    return new Promise((resolve) => {
      const previousFocus = document.activeElement;
      const dialog = AssistantMount.openDialog({
        title: `${descriptions[action]}?`,
        sentence: "GuardRail CI will update this page in your browser. Review the exact arguments below. You can undo an approved change in Agent Activity.",
        confirm: "Approve",
        decline: "Decline",
        details: {},
        exact: `${action} on ${new URL(document.URL).origin} (write)\n${JSON.stringify(args, null, 2)}`,
      }, resolve);
      // Native Escape closes with no confirm value; every other close also declines.
      dialog.addEventListener("cancel", () => dialog.close("decline"));
      dialog.addEventListener("close", () => previousFocus?.focus());
      // If the runtime gives up on this action (timeout or stop), the review must not outlive it.
      signal?.addEventListener("abort", () => dialog.open && dialog.close("decline"), { once: true });
      // openDialog appends Approve, then Decline.
      dialog.querySelectorAll("button")[1].focus();
    });
  }

  /**
   * Record an assistant write or confirmed booking in the visible #agent-activity ledger,
   * with a one-click Undo button for reversible writes (Open Agentic Web Spec §3.1).
   *
   * :param action: Action name without website_ prefix.
   * :param args: Arguments passed by the assistant.
   * :param undo: Undo snapshot from snapshotForUndo(), or null for irreversible actions.
   */
  logAgentChange(action, args, undo) {
    const list = this.dom("agent-activity");
    if (!list) {
      return;
    }
    const emptyNote = this.dom("agent-activity-empty");
    if (emptyNote) {
      emptyNote.hidden = true;
    }

    const li = document.createElement("li");
    const code = document.createElement("code");
    code.textContent = `website_${action}(${JSON.stringify(args)})`;
    li.append(code);

    if (undo) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-secondary btn-undo";
      btn.textContent = "Undo";
      btn.addEventListener("click", () => {
        if (action === "calculate_regression_roi") {
          this.roiResult = { ...undo.roiResult };
          const prsEl = this.dom("roi-prs");
          const rateEl = this.dom("roi-rate");
          const minsEl = this.dom("roi-mins");
          if (prsEl) prsEl.value = String(this.roiResult.monthlyPrs);
          if (rateEl) rateEl.value = String(this.roiResult.hourlyCostUsd);
          if (minsEl) minsEl.value = String(this.roiResult.minutesSavedPerPr);
          this.renderRoi();
        } else if (action === "synthesize_golden_assertions") {
          this.synthesisResult = undo.synthesisResult;
          const domainEl = this.dom("synth-domain");
          const specEl = this.dom("synth-spec");
          const countEl = this.dom("synth-count");
          if (domainEl) domainEl.value = this.synthesisResult.domainName;
          if (specEl) specEl.value = undo.rawSpecText;
          if (countEl) countEl.value = String(this.synthesisResult.count);
          this.renderAssertions();
          this.renderSelectedTier();
        } else if (action === "configure_pilot_package") {
          this.selectedTierId = undo.selectedTierId;
          const selectEl = this.dom("pilot-tier");
          if (selectEl) selectEl.value = this.selectedTierId;
          this.renderTiers();
          this.renderSelectedTier();
        }
        this.version += 1;
        btn.disabled = true;
        btn.textContent = "Undone";
      });
      li.append(btn);
    }

    this.activityItems.unshift(li);
    if (this.activityItems.length > 6) {
      this.activityItems.pop();
    }
    list.replaceChildren(...this.activityItems);
  }

  getState() {
    const tier = SiteData.findTier(this.selectedTierId);
    const catalogNote = this.dom("catalog-note")?.textContent?.trim() || "";
    const slaNote = this.dom("sla-note")?.textContent?.trim() || "";
    const trustNote = this.dom("trust-note")?.textContent?.trim() || SiteData.JURISDICTION;
    const supportNote = this.dom("support-note")?.textContent?.trim() || SiteData.SUPPORT_URL;

    return {
      version: this.version,
      today: SiteData.todayLocal(),
      selectedTier: tier ? { ...tier, priceDisplay: SiteData.formatTierPrice(tier.priceUsd, tier.billing) } : null,
      catalog: SiteData.TIERS.map((item) => ({
        ...item,
        priceDisplay: SiteData.formatTierPrice(item.priceUsd, item.billing),
      })),
      roi: { ...this.roiResult },
      synthesizedAssertions: {
        domainName: this.synthesisResult.domainName,
        count: this.synthesisResult.count,
        previewIds: this.synthesisResult.assertions.map((item) => item.id),
        assertions: this.synthesisResult.assertions,
      },
      latestDossier: this.latestDossier ? { ...this.latestDossier } : null,
      facts: {
        peerUrl: SiteData.PEER_URL,
        checkoutUrl: SiteData.CHECKOUT_URL,
        repoUrl: SiteData.REPO_URL,
        supportUrl: SiteData.SUPPORT_URL,
        catalogNote,
        slaNote,
        trustNote,
        supportNote,
      },
    };
  }

  calculateRoi(args = {}) {
    const calc = SiteData.calculateRoi(args);
    if (!calc.ok) {
      return calc;
    }
    this.roiResult = calc;
    this.version += 1;
    this.showError("roi-error", "");

    const prsEl = this.dom("roi-prs");
    const rateEl = this.dom("roi-rate");
    const minsEl = this.dom("roi-mins");
    if (prsEl) prsEl.value = String(calc.monthlyPrs);
    if (rateEl) rateEl.value = String(calc.hourlyCostUsd);
    if (minsEl) minsEl.value = String(calc.minutesSavedPerPr);

    this.renderRoi();
    return {
      ok: true,
      version: this.version,
      roi: { ...calc },
    };
  }

  synthesizeAssertions(args = {}) {
    const synthesis = SiteData.synthesizeAssertions(args);
    if (!synthesis.ok) {
      return synthesis;
    }
    this.synthesisResult = synthesis;
    this.version += 1;
    this.showError("synth-error", "");

    const domainEl = this.dom("synth-domain");
    const specEl = this.dom("synth-spec");
    const countEl = this.dom("synth-count");
    if (domainEl) domainEl.value = synthesis.domainName;
    if (specEl && args.specText !== undefined) specEl.value = String(args.specText);
    if (countEl) countEl.value = String(synthesis.count);

    this.renderAssertions();
    this.renderSelectedTier();
    return {
      ok: true,
      version: this.version,
      domainName: synthesis.domainName,
      count: synthesis.count,
      assertions: synthesis.assertions,
    };
  }

  configurePilotPackage(args = {}) {
    const tierId = String(args.tierId ?? "").trim();
    const tier = SiteData.findTier(tierId);
    if (!tier) {
      return {
        ok: false,
        reason: `Unknown tier "${tierId}". Choose one of: ${SiteData.tierIds().join(", ")}.`,
        field: "tierId",
      };
    }

    this.selectedTierId = tier.id;
    this.version += 1;
    this.showError("pilot-error", "");

    const selectEl = this.dom("pilot-tier");
    if (selectEl) {
      selectEl.value = tier.id;
    }
    this.renderTiers();
    this.renderSelectedTier();

    const statusEl = this.dom("pilot-status");
    if (statusEl) {
      statusEl.textContent = `Selected ${tier.name} (${SiteData.formatTierPrice(tier.priceUsd, tier.billing)}).`;
    }

    return {
      ok: true,
      version: this.version,
      selectedTier: {
        ...tier,
        priceDisplay: SiteData.formatTierPrice(tier.priceUsd, tier.billing),
      },
    };
  }

  checkPilotScoping(args = {}) {
    if (args.expectedVersion !== undefined && args.expectedVersion !== this.version) {
      return {
        ok: false,
        reason: `The workspace changed (current version ${this.version}, got ${args.expectedVersion}). Read the latest page state and retry.`,
        field: "expectedVersion",
      };
    }
    return SiteData.validatePilotBooking(args, {
      selectedTierId: this.selectedTierId,
      assertionCount: this.synthesisResult.count,
      monthlySavingsUsd: this.roiResult.monthlySavingsUsd,
    });
  }

  submitPilotBooking(args = {}) {
    const check = this.checkPilotScoping(args);
    if (!check.ok) {
      return check;
    }

    const dossierId = `GR-PILOT-${this.version + 1}-${check.tierId.toUpperCase()}`;
    const dossier = {
      ok: true,
      dossierId,
      status: "SCOPED_READY_FOR_CHECKOUT",
      tierId: check.tierId,
      tierName: check.tierName,
      priceUsd: check.priceUsd,
      priceDisplay: check.priceDisplay,
      companyName: check.companyName,
      workEmail: check.workEmail,
      repoUrl: check.repoUrl || "Not specified yet",
      targetDate: check.targetDate,
      notes: check.notes || "Standard written acceptance criteria",
      assertionCount: check.assertionCount,
      estimatedMonthlySavingsUsd: check.monthlySavingsUsd,
      checkoutUrl: SiteData.CHECKOUT_URL,
      refundPolicy: check.refundPolicy,
    };

    this.selectedTierId = check.tierId;
    this.latestDossier = dossier;
    this.version += 1;
    this.showError("pilot-error", "");

    this.syncBookingInputs(args, dossier);
    this.renderTiers();
    this.renderSelectedTier();
    this.renderDossier(dossier);

    const statusEl = this.dom("pilot-status");
    if (statusEl) {
      statusEl.textContent = `Prepared scoping dossier ${dossierId} for ${check.companyName}.`;
    }

    return { ...dossier, version: this.version };
  }

  syncBookingInputs(args, dossier) {
    const pairs = [
      ["pilot-tier", dossier.tierId],
      ["company-name", dossier.companyName],
      ["work-email", dossier.workEmail],
      ["repo-url", args.repoUrl ? String(args.repoUrl).trim() : ""],
      ["target-date", args.targetDate ? String(args.targetDate).trim() : ""],
      ["booking-notes", args.notes ? String(args.notes).trim() : ""],
    ];
    for (const [id, value] of pairs) {
      const el = this.dom(id);
      if (el) {
        el.value = value;
      }
    }
  }

  renderTiers() {
    const container = this.dom("tier-cards");
    if (!container) {
      return;
    }
    const cards = [];
    for (const tier of SiteData.TIERS) {
      const isSelected = tier.id === this.selectedTierId;
      const card = document.createElement("article");
      card.className = isSelected ? "tier-card selected" : "tier-card";

      const top = document.createElement("div");
      const badge = document.createElement("span");
      badge.className = "tier-badge";
      badge.textContent = tier.badge;

      const title = document.createElement("h3");
      title.textContent = tier.name;

      const price = document.createElement("div");
      price.className = "tier-price";
      price.textContent = SiteData.formatTierPrice(tier.priceUsd, tier.billing);

      const summary = document.createElement("p");
      summary.className = "tier-meta";
      summary.textContent = tier.summary;

      const refund = document.createElement("p");
      refund.className = "tier-refund";
      refund.textContent = `${tier.goldenAssertionsIncluded} baseline assertions · ${tier.refundPolicy}`;

      top.append(badge, title, price, summary);

      const bottom = document.createElement("div");
      const btn = document.createElement("button");
      btn.id = `tier-btn-${tier.id}`;
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(isSelected));
      btn.className = isSelected ? "btn-full" : "btn-secondary btn-full";
      btn.textContent = isSelected ? "Selected Tier" : "Select This Tier";
      btn.addEventListener("click", () => {
        this.configurePilotPackage({ tierId: tier.id });
        this.dom(`tier-btn-${tier.id}`)?.focus();
      });
      bottom.append(refund, btn);
      card.append(top, bottom);
      cards.push(card);
    }
    container.replaceChildren(...cards);
  }

  renderRoi() {
    const roi = this.roiResult;
    const hoursEl = this.dom("roi-hours");
    const monthEl = this.dom("roi-monthly-usd");
    const annualEl = this.dom("roi-annual-usd");
    const paybackEl = this.dom("roi-payback-days");
    const recEl = this.dom("roi-recommendation");

    if (hoursEl) hoursEl.textContent = `${roi.monthlyHoursSaved} hrs`;
    if (monthEl) monthEl.textContent = `$${roi.monthlySavingsUsd.toLocaleString("en-US")}`;
    if (annualEl) annualEl.textContent = `$${roi.annualSavingsUsd.toLocaleString("en-US")}`;
    if (paybackEl) {
      paybackEl.textContent = roi.pilotPaybackDays > 365 ? "over 1 year" : `${roi.pilotPaybackDays} days`;
    }

    if (recEl) {
      const recTier = SiteData.findTier(roi.recommendedTierId);
      recEl.textContent = recTier
        ? `Recommended fit for ${roi.monthlyPrs} PRs/mo: ${recTier.name} (${SiteData.formatTierPrice(recTier.priceUsd, recTier.billing)}).`
        : "";
    }
  }

  renderAssertions() {
    const summaryEl = this.dom("synth-summary");
    const outputEl = this.dom("synth-output");
    const synth = this.synthesisResult;

    if (summaryEl) {
      summaryEl.textContent = `Generated ${synth.count} cloze-masked regression assertions for ${synth.domainName}.`;
    }
    if (!outputEl) {
      return;
    }
    const cards = [];
    for (const item of synth.assertions) {
      const card = document.createElement("div");
      card.className = "assertion-card";

      const head = document.createElement("div");
      head.className = "assertion-head";
      const idSpan = document.createElement("span");
      idSpan.textContent = `${item.id} · ${item.category}`;
      const expectSpan = document.createElement("span");
      expectSpan.textContent = item.mustContain.length
        ? `mustContain: ${item.mustContain.join(", ")}`
        : "semantic check";
      head.append(idSpan, expectSpan);

      const promptP = document.createElement("p");
      promptP.className = "assertion-prompt";
      promptP.textContent = item.prompt;

      card.append(head, promptP);
      cards.push(card);
    }
    outputEl.replaceChildren(...cards);
  }

  renderSelectedTier() {
    const tier = SiteData.findTier(this.selectedTierId);
    const nameEl = this.dom("selected-tier-name");
    const priceEl = this.dom("selected-tier-price");
    const countEl = this.dom("booking-assertions-count");
    if (tier && nameEl) nameEl.textContent = tier.name;
    if (tier && priceEl) priceEl.textContent = SiteData.formatTierPrice(tier.priceUsd, tier.billing);
    if (countEl) countEl.textContent = String(this.synthesisResult.count);
  }

  renderDossier(dossier) {
    const section = this.dom("dossier-confirmation");
    const summaryEl = this.dom("dossier-summary");
    const itemsEl = this.dom("dossier-items");
    const totalEl = this.dom("dossier-total");
    const downloadEl = this.dom("dossier-download-link");
    const linkEl = this.dom("dossier-checkout-link");

    if (!section) {
      return;
    }
    if (summaryEl) {
      summaryEl.textContent = `Dossier ${dossier.dossierId} validated for ${dossier.companyName} (${dossier.workEmail}). Kickoff target: ${dossier.targetDate}.`;
    }
    if (itemsEl) {
      const rows = [
        `Package: ${dossier.tierName} (${dossier.priceDisplay})`,
        `Target Repo / Docs: ${dossier.repoUrl}`,
        `Queued Starter Assertions: ${dossier.assertionCount}`,
        `Projected Engineering Savings: $${dossier.estimatedMonthlySavingsUsd.toLocaleString("en-US")}/mo`,
        `Guarantee: ${dossier.refundPolicy}`,
        `Notes: ${dossier.notes}`,
      ];
      const listItems = [];
      for (const text of rows) {
        const li = document.createElement("li");
        li.textContent = text;
        listItems.push(li);
      }
      itemsEl.replaceChildren(...listItems);
    }
    if (totalEl) {
      totalEl.textContent = `Configured Package Total: ${dossier.priceDisplay} · Status: Validated Locally (No Payment Collected)`;
    }
    if (downloadEl) {
      const yaml = [
        `# GuardRail CI Pilot Dossier (${dossier.dossierId})`,
        `company: ${JSON.stringify(dossier.companyName)}`,
        `email: ${JSON.stringify(dossier.workEmail)}`,
        `tier: ${dossier.tierId}`,
        `price_usd: ${dossier.priceUsd}`,
        `repo_url: ${JSON.stringify(dossier.repoUrl)}`,
        `kickoff_target: ${JSON.stringify(dossier.targetDate)}`,
        `assertions:`,
        ...this.synthesisResult.assertions.map(
          (a) => `  - id: ${a.id}\n    category: ${a.category}\n    must_contain: ${JSON.stringify(a.mustContain)}`,
        ),
      ].join("\n");
      downloadEl.href = `data:text/yaml;charset=utf-8,${encodeURIComponent(yaml)}`;
    }
    if (linkEl) {
      linkEl.href = dossier.checkoutUrl;
    }
    section.hidden = false;
  }

  static boot() {
    const page = new App();
    App.page = page;
    page.mount();
    return page;
  }
}

if (typeof document !== "undefined") {
  App.boot();
}

import { SiteData } from "./site-data.js";

/**
 * Shared page controller for GuardRail CI.
 *
 * Both manual UI handlers on index.html and assistant actions in site-actions.js call the
 * same validation, ROI math, assertion synthesis, configuration, and booking methods on
 * App.page, keeping page state and agent state identical.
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
  }

  /**
   * Look up an element safely by ID without throwing in headless or partial DOM runs.
   *
   * :param id: Element id string.
   * :return: Matching element or null.
   */
  dom(id) {
    return typeof document !== "undefined" ? document.getElementById(id) : null;
  }

  /**
   * Return the catalog IDs for tool input schema enums.
   *
   * :return: List of tier IDs.
   */
  catalogIds() {
    return SiteData.tierIds();
  }

  /**
   * Bind browser event listeners and render initial page state.
   */
  mount() {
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
      this.showError("roi-error", result.ok ? "" : result.reason);
    });

    this.dom("btn-synthesize")?.addEventListener("click", () => {
      const rawDomain = this.dom("synth-domain")?.value;
      const rawSpec = this.dom("synth-spec")?.value;
      const rawCount = this.dom("synth-count")?.value;
      const domainName = rawDomain ? rawDomain : "GuardRail CI Docs";
      const specText = rawSpec ? rawSpec : SiteData.DEFAULT_SPEC;
      const maxCases = rawCount !== undefined && rawCount !== "" ? Number(rawCount) : 5;
      const result = this.synthesizeAssertions({ domainName, specText, maxCases });
      this.showError("synth-error", result.ok ? "" : result.reason);
    });

    this.dom("pilot-tier")?.addEventListener("change", (event) => {
      const result = this.configurePilotPackage({ tierId: event.target.value });
      this.showError("pilot-error", result.ok ? "" : result.reason);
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
      this.showError("pilot-error", "");
    });
  }

  /**
   * Show or hide a validation message element.
   *
   * :param id: Error element ID.
   * :param message: Error message text, or empty string to hide.
   */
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

  /**
   * Focus the manual form input associated with a validation failure.
   *
   * :param field: Logical field name returned by SiteData validators.
   */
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
   * Read the catalog, public page facts, current workspace configuration, version, and
   * any prepared scoping dossier.
   *
   * :return: Plain JSON snapshot of the page.
   */
  getState() {
    const tier = SiteData.findTier(this.selectedTierId);
    const catalogNote = this.dom("catalog-note")?.textContent?.trim() || "";
    const slaNote = this.dom("sla-note")?.textContent?.trim() || "";
    const trustNote = this.dom("trust-note")?.textContent?.trim() || SiteData.JURISDICTION;
    const supportNote = this.dom("support-note")?.textContent?.trim() || SiteData.SUPPORT_EMAIL;

    return {
      version: this.version,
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
        checkoutUrl: SiteData.CHECKOUT_URL,
        repoUrl: SiteData.REPO_URL,
        supportEmail: SiteData.SUPPORT_EMAIL,
        catalogNote,
        slaNote,
        trustNote,
        supportNote,
      },
    };
  }

  /**
   * Calculate monthly and annual engineering ROI and update page state + version.
   *
   * :param args: Object with monthlyPrs, hourlyCostUsd, minutesSavedPerPr.
   * :return: Updated ROI projection and state version, or {ok: false, reason, field}.
   */
  calculateRoi(args = {}) {
    const calc = SiteData.calculateRoi(args);
    if (!calc.ok) {
      return calc;
    }
    this.roiResult = calc;
    this.version += 1;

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

  /**
   * Generate deterministic Golden Q&A assertions from pasted documentation or OpenAPI text.
   *
   * :param args: Object with domainName, specText, and maxCases.
   * :return: Generated assertions and state version, or {ok: false, reason, field}.
   */
  synthesizeAssertions(args = {}) {
    const synthesis = SiteData.synthesizeAssertions(args);
    if (!synthesis.ok) {
      return synthesis;
    }
    this.synthesisResult = synthesis;
    this.version += 1;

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

  /**
   * Select a commercial GuardRail CI tier for the pilot dossier form and update version.
   *
   * :param args: Object with tierId.
   * :return: Updated tier configuration and version, or {ok: false, reason, field}.
   */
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

  /**
   * Validate pilot booking details without changing page state (used by confirmation dialog).
   *
   * :param args: Candidate booking payload.
   * :return: Validation result + human-readable metrics, or {ok: false, reason, field}.
   */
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

  /**
   * Prepare the confirmed scoping dossier, render the page confirmation panel, and increment version.
   *
   * :param args: Validated booking payload including expectedVersion when called by an agent.
   * :return: Prepared scoping dossier receipt or {ok: false, reason, field}.
   */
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

  /**
   * Synchronize visible form fields when an agent submits a booking cleanly.
   *
   * :param args: Confirmed booking arguments.
   * :param dossier: Prepared scoping dossier object.
   */
  syncBookingInputs(args, dossier) {
    const pairs = [
      ["pilot-tier", dossier.tierId],
      ["company-name", dossier.companyName],
      ["work-email", dossier.workEmail],
      ["repo-url", args.repoUrl || ""],
      ["target-date", args.targetDate || ""],
      ["booking-notes", args.notes || ""],
    ];
    for (const [id, value] of pairs) {
      const el = this.dom(id);
      if (el) {
        el.value = value;
      }
    }
  }

  /**
   * Render tier selection cards into #tier-cards using DOM creation methods only.
   */
  renderTiers() {
    const container = this.dom("tier-cards");
    if (!container) {
      return;
    }
    const cards = [];
    for (const tier of SiteData.TIERS) {
      const card = document.createElement("article");
      card.className = tier.id === this.selectedTierId ? "tier-card selected" : "tier-card";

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
      btn.type = "button";
      btn.className = tier.id === this.selectedTierId ? "btn-full" : "btn-secondary btn-full";
      btn.textContent = tier.id === this.selectedTierId ? "Selected Tier" : "Select This Tier";
      btn.addEventListener("click", () => {
        this.configurePilotPackage({ tierId: tier.id });
      });
      bottom.append(refund, btn);
      card.append(top, bottom);
      cards.push(card);
    }
    container.replaceChildren(...cards);
  }

  /**
   * Update the KPI cards and tier recommendation under #calculator.
   */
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
    if (paybackEl) paybackEl.textContent = `${roi.pilotPaybackDays} days`;

    if (recEl) {
      const recTier = SiteData.findTier(roi.recommendedTierId);
      recEl.textContent = recTier
        ? `Recommended fit for ${roi.monthlyPrs} PRs/mo: ${recTier.name} (${SiteData.formatTierPrice(recTier.priceUsd, recTier.billing)}).`
        : "";
    }
  }

  /**
   * Render synthesized Golden Q&A assertions under #synthesizer.
   */
  renderAssertions() {
    const summaryEl = this.dom("synth-summary");
    const outputEl = this.dom("synth-output");
    const synth = this.synthesisResult;

    if (summaryEl) {
      summaryEl.textContent = `Generated ${synth.count} deterministic regression assertions for ${synth.domainName}.`;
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

  /**
   * Refresh the selected tier banner and queued assertions count in the booking panel.
   */
  renderSelectedTier() {
    const tier = SiteData.findTier(this.selectedTierId);
    const nameEl = this.dom("selected-tier-name");
    const priceEl = this.dom("selected-tier-price");
    const countEl = this.dom("booking-assertions-count");
    if (tier && nameEl) nameEl.textContent = tier.name;
    if (tier && priceEl) priceEl.textContent = SiteData.formatTierPrice(tier.priceUsd, tier.billing);
    if (countEl) countEl.textContent = String(this.synthesisResult.count);
  }

  /**
   * Render the confirmed scoping dossier banner cleanly below the workspace panels.
   *
   * :param dossier: Dossier object returned by submitPilotBooking.
   */
  renderDossier(dossier) {
    const section = this.dom("dossier-confirmation");
    const summaryEl = this.dom("dossier-summary");
    const itemsEl = this.dom("dossier-items");
    const totalEl = this.dom("dossier-total");
    const linkEl = this.dom("dossier-checkout-link");

    if (!section) {
      return;
    }
    if (summaryEl) {
      summaryEl.textContent = `Dossier ${dossier.dossierId} prepared for ${dossier.companyName} (${dossier.workEmail}). Kickoff target: ${dossier.targetDate}.`;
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
      totalEl.textContent = `Configured Package Total: ${dossier.priceDisplay} · Status: Ready for PayPal Checkout`;
    }
    if (linkEl) {
      linkEl.href = dossier.checkoutUrl;
    }
    section.hidden = false;
  }

  /**
   * Create the singleton page instance for real browser visits.
   *
   * :return: Initialized App instance.
   */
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

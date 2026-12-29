/**
 * Pure product catalog, pricing, validation, ROI math, and deterministic Cloze-Masked
 * Golden Assertion synthesis for GuardRail CI.
 *
 * This module never touches document or window, so both the interactive page controller
 * (script.js) and the headless bridge frame (bridge/bridge-actions.js) can import it safely.
 */
export class SiteData {
  static PEER_URL = "https://kevin9327.github.io/license-ledger/license_ledger";
  static CHECKOUT_URL = "https://github.com/qinshihuangtheconqueror/guardrail-agentic-web/issues/new?title=Paid+Pilot+Kickoff+Request";
  static REPO_URL = "https://github.com/qinshihuangtheconqueror/guardrail-agentic-web";
  static SUPPORT_URL = "https://github.com/qinshihuangtheconqueror/guardrail-agentic-web/issues";
  static JURISDICTION = "Operated by Money Cat Labs from Vietnam (GMT+7), serving global B2B teams.";
  static DEFAULT_PR_COUNT = 24;
  static DEFAULT_HOURLY_RATE = 110;
  static DEFAULT_MINUTES_SAVED = 75;
  static DEFAULT_SPEC = [
    "# GuardRail CI API & Policy",
    "GET /v1/checks returns passing golden assertion counts and schema drift score in under 3 minutes.",
    "POST /v1/golden-sets accepts up to 4000 characters of Markdown or OpenAPI per request.",
    "Paid Pilot includes 50 golden Q&A assertions delivered via GitHub PR within 5 business days for $790 USD.",
    "All RAG prompts execute inside the customer's own GitHub Actions runner without uploading secrets to external servers.",
    "Paid Pilot carries a 100% refund guarantee if agreed written acceptance criteria are not met.",
  ].join("\n");

  static ASSERTION_GUARDS = {
    endpoint_contract: ["404 Not Found", "deprecated endpoint"],
    pricing_accuracy: ["free of charge", "price varies"],
    sla_factuality: ["best effort only", "no guarantee"],
    domain_grounding: ["I'm not sure", "unverified estimate"],
  };

  static STOPWORDS = new Set([
    "about", "after", "their", "there", "these", "those", "which", "while",
    "within", "without", "where", "other", "under", "every", "includes",
    "returns", "carries", "accepts",
  ]);

  static TIERS = [
    {
      id: "entry_kit",
      name: "Starter Kit CLI + GitHub Actions",
      badge: "ENTRY · SELF-SERVE",
      priceUsd: 149,
      billing: "one-time",
      deliveryDays: 0,
      goldenAssertionsIncluded: 25,
      summary: "Instant GitHub Actions YAML, guardrail-ci CLI, and 25 customizable starter assertions.",
      refundPolicy: "14-day technical defect refund.",
    },
    {
      id: "paid_pilot",
      name: "5-Day Turnkey RAG Regression Paid Pilot",
      badge: "CORE · MOST POPULAR",
      priceUsd: 790,
      billing: "fixed-scope",
      deliveryDays: 5,
      goldenAssertionsIncluded: 50,
      summary: "We ingest 1 docs/OpenAPI source, synthesize 50+ deterministic assertions, and open a passing PR gate in 5 business days.",
      refundPolicy: "100% refund if written acceptance criteria are not met.",
    },
    {
      id: "turnkey_suite",
      name: "Full AI Reliability & Guardrail Suite",
      badge: "PREMIUM · MULTI-REPO",
      priceUsd: 1950,
      billing: "fixed-scope",
      deliveryDays: 10,
      goldenAssertionsIncluded: 150,
      summary: "Multi-repo CI coverage, 150+ golden assertions, JSON schema & tool-call drift checks, plus team runbook.",
      refundPolicy: "100% milestone-backed written acceptance criteria.",
    },
    {
      id: "recurring_retainer",
      name: "Continuous Drift Watch & Weekly Care",
      badge: "RECURRING · CANCEL ANYTIME",
      priceUsd: 249,
      billing: "monthly",
      deliveryDays: 7,
      goldenAssertionsIncluded: 50,
      summary: "Weekly automated golden-set refresh as product docs and API specs evolve. Cancel with one click anytime.",
      refundPolicy: "Cancel before renewal date with zero lock-in.",
    },
  ];

  /**
   * Return today's date in the visitor's local timezone so evening US visitors can pick today
   * and the LLM assistant can resolve relative date phrases accurately.
   *
   * :param now: Date instance (defaults to current clock).
   * :return: Object with iso (YYYY-MM-DD) and human-readable display string.
   */
  static todayLocal(now = new Date()) {
    const iso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const display = now.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return { iso, display };
  }

  static findTier(tierId) {
    return SiteData.TIERS.find((tier) => tier.id === tierId) || null;
  }

  static tierIds() {
    return SiteData.TIERS.map((tier) => tier.id);
  }

  static formatTierPrice(amountUsd, billing = "fixed-scope") {
    const formatted = `$${Number(amountUsd).toLocaleString("en-US")}`;
    return billing === "monthly" ? `${formatted}/mo` : formatted;
  }

  static calculateRoi(input = {}) {
    const monthlyPrs = Number(input.monthlyPrs ?? SiteData.DEFAULT_PR_COUNT);
    const hourlyCostUsd = Number(input.hourlyCostUsd ?? SiteData.DEFAULT_HOURLY_RATE);
    const minutesSavedPerPr = Number(input.minutesSavedPerPr ?? SiteData.DEFAULT_MINUTES_SAVED);

    if (!Number.isFinite(monthlyPrs) || monthlyPrs < 1 || monthlyPrs > 5000) {
      return { ok: false, reason: "Monthly PR count must be between 1 and 5000.", field: "monthlyPrs" };
    }
    if (!Number.isFinite(hourlyCostUsd) || hourlyCostUsd < 20 || hourlyCostUsd > 500) {
      return { ok: false, reason: "Engineer hourly rate must be between $20 and $500 USD.", field: "hourlyCostUsd" };
    }
    if (!Number.isFinite(minutesSavedPerPr) || minutesSavedPerPr < 5 || minutesSavedPerPr > 480) {
      return { ok: false, reason: "Manual QA minutes saved per PR must be between 5 and 480.", field: "minutesSavedPerPr" };
    }

    const monthlyHoursSaved = Math.round(((monthlyPrs * minutesSavedPerPr) / 60) * 10) / 10;
    const monthlySavingsUsd = Math.round(monthlyHoursSaved * hourlyCostUsd);
    const annualSavingsUsd = monthlySavingsUsd * 12;
    const pilotPriceUsd = SiteData.findTier("paid_pilot")?.priceUsd ?? 790;
    const pilotPaybackDays = monthlySavingsUsd > 0 ? Math.max(1, Math.round((pilotPriceUsd / monthlySavingsUsd) * 30)) : 365;
    const recommendedTierId = monthlyPrs >= 60 ? "turnkey_suite" : monthlyPrs >= 8 ? "paid_pilot" : "entry_kit";

    return {
      ok: true,
      monthlyPrs,
      hourlyCostUsd,
      minutesSavedPerPr,
      monthlyHoursSaved,
      monthlySavingsUsd,
      annualSavingsUsd,
      pilotPaybackDays,
      recommendedTierId,
    };
  }

  /**
   * Extract non-tautological, cloze-masked Golden Q&A regression assertions from Markdown
   * docs or OpenAPI excerpts. Headings provide section context; every mustContain token is
   * guaranteed to be a literal substring of sourceExcerpt and masked out of prompt ("____").
   *
   * :param input: Object with domainName, specText, and maxCases.
   * :return: Result object with structured assertions or {ok: false, reason, field}.
   */
  static synthesizeAssertions(input = {}) {
    const domainName = String(input.domainName ?? "GuardRail CI Docs").trim();
    const specText = String(input.specText ?? "").trim();
    const maxCases = Number(input.maxCases ?? 5);

    if (!domainName || domainName.length > 80) {
      return { ok: false, reason: "Give a short service or docs name up to 80 characters.", field: "domainName" };
    }
    if (specText.length < 15 || specText.length > 4000) {
      return { ok: false, reason: "Paste a documentation or OpenAPI excerpt between 15 and 4000 characters.", field: "specText" };
    }
    if (!Number.isInteger(maxCases) || maxCases < 1 || maxCases > 15) {
      return { ok: false, reason: "Assertion count must be an integer between 1 and 15.", field: "maxCases" };
    }

    const tidy = (s) => s.replace(/[.,;:]+$/, "");
    const assertions = [];
    const seen = new Set();
    let section = "";

    for (const raw of specText.split(/\r?\n/)) {
      if (assertions.length >= maxCases) break;
      const heading = raw.match(/^\s*#{1,6}\s+(.*)$/);
      if (heading) {
        section = heading[1].trim();
        continue;
      }
      const sentence = raw.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "").trim();
      if (sentence.length < 12 || seen.has(sentence.toLowerCase())) continue;
      seen.add(sentence.toLowerCase());

      const routes = (sentence.match(/\b(?:GET|POST|PUT|PATCH|DELETE)\s+\/[^\s,;)]+/g) || []).map(tidy);
      const prices = (sentence.match(/\$\d[\d,]*(?:\.\d+)?/g) || []).map(tidy);
      const numbers = (
        sentence.match(/\b\d+(?:\.\d+)?\s*(?:%|ms\b|seconds?\b|minutes?\b|hours?\b|(?:business\s+)?days?\b|weeks?\b|months?\b|characters?\b)/gi) || []
      ).map(tidy);

      let mustContain = [...new Set([...routes, ...prices, ...numbers])];
      if (!mustContain.length) {
        const words = sentence
          .split(/\s+/)
          .map((t) => t.replace(/^[^\w/]+|[^\w/]+$/g, ""))
          .filter((t) => t.length >= 4 && !SiteData.STOPWORDS.has(t.toLowerCase()));
        const proper = words.filter((t, i) => i > 0 && /^[A-Z]/.test(t));
        mustContain = [...new Set([...proper, ...words])].slice(0, 2);
      }

      const category = routes.length
        ? "endpoint_contract"
        : prices.length
          ? "pricing_accuracy"
          : numbers.length
            ? "sla_factuality"
            : "domain_grounding";

      let cloze = sentence;
      for (const fact of mustContain) {
        cloze = cloze.split(fact).join("____");
      }

      assertions.push({
        id: `GR-${String(assertions.length + 1).padStart(2, "0")}`,
        category,
        section: section || domainName,
        prompt: `Using only the ${domainName} source, fill in the blanks: "${cloze.slice(0, 140)}"`,
        mustContain,
        mustNotContain: SiteData.ASSERTION_GUARDS[category],
        sourceExcerpt: sentence,
      });
    }

    if (!assertions.length) {
      return {
        ok: false,
        reason: "No factual sentences found. Paste lines of at least 12 characters (Markdown headings are skipped).",
        field: "specText",
      };
    }

    return {
      ok: true,
      domainName,
      count: assertions.length,
      assertions,
    };
  }

  static validatePilotBooking(args = {}, context = {}) {
    const tierId = args.tierId || context.selectedTierId || "paid_pilot";
    const tier = SiteData.findTier(tierId);
    if (!tier) {
      return { ok: false, reason: `Unknown tier "${tierId}". Choose one of ${SiteData.tierIds().join(", ")}.`, field: "tierId" };
    }

    const companyName = String(args.companyName ?? "").trim();
    if (!companyName || companyName.length > 80) {
      return { ok: false, reason: "Enter your name and company (up to 80 characters).", field: "companyName" };
    }

    const workEmail = String(args.workEmail ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(workEmail) || workEmail.length > 120) {
      return { ok: false, reason: "Enter a valid business email address for your receipt and GitHub PR invite.", field: "workEmail" };
    }

    const repoUrl = String(args.repoUrl ?? "").trim();
    if (repoUrl) {
      let parsed = null;
      try {
        parsed = new URL(repoUrl);
      } catch {
        parsed = null;
      }
      if (!parsed || parsed.protocol !== "https:") {
        return { ok: false, reason: "Repository or docs URL must start with https://.", field: "repoUrl" };
      }
      if (repoUrl.length > 250) {
        return { ok: false, reason: "Repository or docs URL must be 250 characters or fewer.", field: "repoUrl" };
      }
    }

    const targetDate = String(args.targetDate ?? "").trim();
    if (targetDate) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
        return { ok: false, reason: "Preferred kickoff date must use YYYY-MM-DD format.", field: "targetDate" };
      }
      const parsedDate = new Date(`${targetDate}T00:00:00Z`);
      if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== targetDate) {
        return { ok: false, reason: "Enter a real calendar date in YYYY-MM-DD format.", field: "targetDate" };
      }
      const todayIso = SiteData.todayLocal().iso;
      if (targetDate < todayIso) {
        return { ok: false, reason: `Kickoff date cannot be in the past (today is ${todayIso}).`, field: "targetDate" };
      }
    }

    const notes = String(args.notes ?? "").trim();
    if (notes.length > 300) {
      return { ok: false, reason: "Acceptance criteria notes must be 300 characters or fewer.", field: "notes" };
    }

    return {
      ok: true,
      tier,
      tierId: tier.id,
      tierName: tier.name,
      priceUsd: tier.priceUsd,
      priceDisplay: SiteData.formatTierPrice(tier.priceUsd, tier.billing),
      companyName,
      workEmail,
      repoUrl,
      targetDate: targetDate || "Not specified — we'll propose dates by email",
      notes,
      assertionCount: context.assertionCount ?? 0,
      monthlySavingsUsd: context.monthlySavingsUsd ?? 0,
      checkoutUrl: SiteData.CHECKOUT_URL,
      refundPolicy: tier.refundPolicy,
    };
  }
}

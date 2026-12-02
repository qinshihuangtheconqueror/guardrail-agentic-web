import { SiteData } from "../site-data.js";
import { trustedHtml } from "../runtime/trusted-types.js";

/**
 * Shares public, stateless GuardRail CI read capabilities with calling Open Agentic Web
 * partner sites via the hidden action-bridge frame. Never exposes private session state or writes.
 */
class BridgeActions {
  static EVERY_SITE = ["*"];
  static PAGE = new URL("../index.html", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.calculateRoiAction());
    actions.register(BridgeActions.synthesizeAssertionsAction());
  }

  static readStateAction() {
    return {
      name: "get_workspace_state",
      description:
        "Read GuardRail CI's public commercial tiers, USD pricing, refund guarantees, SLA notes, official PayPal Business checkout URL, GitHub CLI repository URL, and GitHub Issues support URL. Changes nothing. Call before answering about GuardRail CI pricing or guarantees.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  static async readState() {
    let facts = {
      checkoutUrl: SiteData.CHECKOUT_URL,
      repoUrl: SiteData.REPO_URL,
      supportUrl: SiteData.SUPPORT_URL,
      catalogNote: "",
      slaNote: "",
      trustNote: SiteData.JURISDICTION,
      supportNote: SiteData.SUPPORT_URL,
    };
    try {
      const page = await BridgeActions.readPage(BridgeActions.PAGE);
      facts = {
        ...facts,
        catalogNote: page.querySelector("#catalog-note")?.textContent.trim() || "",
        slaNote: page.querySelector("#sla-note")?.textContent.trim() || "",
        trustNote: page.querySelector("#trust-note")?.textContent.trim() || SiteData.JURISDICTION,
        supportNote: page.querySelector("#support-note")?.textContent.trim() || SiteData.SUPPORT_URL,
      };
    } catch {
      // Static SiteData facts remain intact when bridge runs without DOMParser.
    }

    return {
      today: SiteData.todayLocal(),
      catalog: SiteData.TIERS.map((tier) => ({
        ...tier,
        priceDisplay: SiteData.formatTierPrice(tier.priceUsd, tier.billing),
      })),
      facts,
    };
  }

  static calculateRoiAction() {
    return {
      name: "calculate_regression_roi",
      description:
        "Compute estimated monthly engineering hours and USD payroll saved by gating RAG/prompt PRs with GuardRail CI. Pure read-only calculation.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["monthlyPrs", "hourlyCostUsd", "minutesSavedPerPr"],
        properties: {
          monthlyPrs: { type: "integer", minimum: 1, maximum: 5000 },
          hourlyCostUsd: { type: "integer", minimum: 20, maximum: 500 },
          minutesSavedPerPr: { type: "integer", minimum: 5, maximum: 480 },
        },
      },
      execute: (args) => SiteData.calculateRoi(args),
    };
  }

  static synthesizeAssertionsAction() {
    return {
      name: "synthesize_golden_assertions",
      description:
        "Generate deterministic cloze-masked Golden Q&A regression test assertions from pasted Markdown documentation or OpenAPI route excerpts. Pure read-only synthesis.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["domainName", "specText", "maxCases"],
        properties: {
          domainName: { type: "string", minLength: 1, maxLength: 80 },
          specText: { type: "string", minLength: 15, maxLength: 4000 },
          maxCases: { type: "integer", minimum: 1, maximum: 15 },
        },
      },
      execute: (args) => SiteData.synthesizeAssertions(args),
    };
  }

  static async readPage(url) {
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page needs a browser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The site's page answered ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

export const registerActions = BridgeActions.registerActions;

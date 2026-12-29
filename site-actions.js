import { App } from "./script.js";
import { SiteData } from "./site-data.js";

/**
 * Registers GuardRail CI operations with the Neuro SAN browser runtime.
 * Only actions listed in agent-manifest.json's actions.agentTools become website_<name> tools.
 */
class SiteActions {
  static writeTail = Promise.resolve();

  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.calculateRoiAction());
    actions.register(SiteActions.synthesizeAssertionsAction());
    actions.register(SiteActions.configurePilotAction());
    actions.register(SiteActions.submitPilotBookingAction());
  }

  /**
   * Wrap write and irreversible actions so successful modifications appear in the visible
   * #agent-activity ledger, with one-click Undo for reversible writes (Spec §3.1).
   */
  static traced(name, fn) {
    if (name !== "submit_pilot_booking") {
      return (args, { signal } = {}) => {
        // Freeze the reviewed payload across the asynchronous visitor decision.
        const exactArgs = JSON.parse(JSON.stringify(args));
        const run = async () => {
          const approved = await App.page.confirmAgentWrite(name, exactArgs, signal);
          // A late approval after the runtime timed out must not change the page.
          if (!approved || signal?.aborted) {
            return { ok: false, status: "cancelled", reason: "Visitor declined; nothing changed." };
          }
          const undo = App.page.snapshotForUndo();
          const result = fn(exactArgs);
          if (result && result.ok !== false) {
            App.page.logAgentChange(name, exactArgs, undo);
          }
          return result;
        };
        // Model tools can run in parallel; show only one write review at a time.
        const pending = SiteActions.writeTail.then(run);
        SiteActions.writeTail = pending.then(() => undefined, () => undefined);
        return pending;
      };
    }
    return (args) => {
      const undo = name === "submit_pilot_booking" ? null : App.page.snapshotForUndo();
      const result = fn(args);
      if (result && result.ok !== false) {
        App.page.logAgentChange(name, args, undo);
      }
      return result;
    };
  }

  static readStateAction() {
    return {
      name: "get_workspace_state",
      description:
        "Read GuardRail CI's commercial tiers, USD prices, refund guarantees, today's local date, live engineering ROI calculator values, currently synthesized Golden Q&A assertions, current workspace version, latest scoping dossier, and official checkout/GitHub/support links. Changes nothing. Call it before answering about pricing, guarantees, dates, or current selections, and again in the same turn before writing or booking.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  static readState() {
    return App.page.getState();
  }

  static calculateRoiAction() {
    return {
      name: "calculate_regression_roi",
      description:
        "Calculate monthly and annual engineering hours and USD payroll saved by gating RAG/prompt PRs in CI, and update the live calculator on the page. Call it only when the visitor asks for an ROI estimate or provides PR volume, hourly rate, or manual QA minutes. Returns the updated ROI metrics and new state version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["monthlyPrs", "hourlyCostUsd", "minutesSavedPerPr"],
        properties: {
          monthlyPrs: {
            type: "integer",
            minimum: 1,
            maximum: 5000,
            description: "Number of prompt, RAG, or documentation Pull Requests shipped per month.",
          },
          hourlyCostUsd: {
            type: "integer",
            minimum: 20,
            maximum: 500,
            description: "Fully loaded senior engineer hourly rate in USD.",
          },
          minutesSavedPerPr: {
            type: "integer",
            minimum: 5,
            maximum: 480,
            description: "Manual QA and review minutes saved per Pull Request.",
          },
        },
      },
      execute: SiteActions.traced("calculate_regression_roi", SiteActions.calculateRoi),
    };
  }

  static calculateRoi(args) {
    return App.page.calculateRoi(args);
  }

  static synthesizeAssertionsAction() {
    return {
      name: "synthesize_golden_assertions",
      description:
        "Extract deterministic cloze-masked Golden Q&A regression assertions from pasted Markdown docs, pricing policies, or OpenAPI routes, and update the synthesizer list on the page. Call it only when the visitor asks to generate test cases and gives product docs/API text. Returns the structured assertions and new state version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["domainName", "specText", "maxCases"],
        properties: {
          domainName: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Short service, API, or product name.",
          },
          specText: {
            type: "string",
            minLength: 15,
            maxLength: 4000,
            description: "Raw Markdown documentation, policy clauses, or OpenAPI route excerpt.",
          },
          maxCases: {
            type: "integer",
            minimum: 1,
            maximum: 15,
            description: "Maximum number of Golden Q&A test assertions to generate (1 to 15).",
          },
        },
      },
      execute: SiteActions.traced("synthesize_golden_assertions", SiteActions.synthesizeAssertions),
    };
  }

  static synthesizeAssertions(args) {
    return App.page.synthesizeAssertions(args);
  }

  static configurePilotAction() {
    return {
      name: "configure_pilot_package",
      description:
        "Select one of GuardRail CI's four commercial tiers in the booking form on the page. Call it only when the visitor asks to select or switch tiers, using a tierId from website_get_workspace_state. Returns the selected tier details and new workspace version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["tierId"],
        properties: {
          tierId: {
            type: "string",
            enum: SiteData.tierIds(),
            description: "Exact commercial tier ID from website_get_workspace_state.",
          },
        },
      },
      execute: SiteActions.traced("configure_pilot_package", SiteActions.configurePilot),
    };
  }

  static configurePilot(args) {
    return App.page.configurePilotPackage(args);
  }

  static submitPilotBookingAction() {
    return {
      name: "submit_pilot_booking",
      description:
        "Prepare a validated Pilot Scoping Dossier, downloadable guardrail.yml config, and GitHub kickoff issue link on the page for the configured tier. First ask the visitor for their name/company and business email (plus optional HTTPS GitHub repo/docs URL, kickoff date YYYY-MM-DD, and acceptance notes). In the turn you call it, first call website_get_workspace_state and wait for its result so you pass the latest expectedVersion; results from earlier turns are not kept. The browser shows a confirmation dialog before running.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["companyName", "workEmail", "expectedVersion"],
        properties: {
          tierId: {
            type: "string",
            enum: SiteData.tierIds(),
            description: "Commercial tier ID from website_get_workspace_state.",
          },
          companyName: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Visitor name and company, such as Alex Rivera · Acme SaaS.",
          },
          workEmail: {
            type: "string",
            minLength: 5,
            maxLength: 120,
            description: "Business email for receipt, scoping dossier, and GitHub PR invite.",
          },
          repoUrl: {
            type: "string",
            maxLength: 250,
            description: "Optional HTTPS URL of the target GitHub repository or public docs.",
          },
          targetDate: {
            type: "string",
            maxLength: 20,
            description: "Optional preferred kickoff date in YYYY-MM-DD format (today or later).",
          },
          notes: {
            type: "string",
            maxLength: 300,
            description: "Optional acceptance criteria or test coverage notes.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "Latest workspace version from website_get_workspace_state (or a write made after it in this turn).",
          },
        },
      },
      execute: SiteActions.traced("submit_pilot_booking", SiteActions.submitPilotBooking),
    };
  }

  static submitPilotBooking(args) {
    return App.page.submitPilotBooking(args);
  }
}

export const registerActions = SiteActions.registerActions;

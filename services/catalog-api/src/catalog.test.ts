import { describe, expect, it } from "vitest";
import { CatalogStore } from "./catalog.js";

describe("CatalogStore seed contracts", () => {
  it("loads the syllabus-aligned showcase catalog", async () => {
    const catalog = await CatalogStore.load();

    expect(catalog.list()).toHaveLength(29);
    expect(catalog.industries()).toHaveLength(12);
    expect(catalog.list({ industry: "retail" }).map((item) => item.id)).toEqual([
      "retail-online-order-decision-lab",
      "retail-assortment-copilot",
      "retail-demand-forecasting-lab",
      "retail-product-recommendations-lab",
    ]);
    const fraudLab = catalog.list().find((item) => item.id === "financial-fraud-detection-lab");
    expect(fraudLab?.title).toBe("Card Transaction Fraud Detection");
    expect(fraudLab?.demoStatus).toBe("available");
    expect(fraudLab?.courseCaseId).toBe("financial-fraud-detection");
    const pneumoniaLab = catalog.list().find(
      (item) => item.id === "healthcare-pneumonia-prioritization-lab",
    );
    expect(pneumoniaLab?.demoStatus).toBe("available");
    expect(pneumoniaLab?.courseCaseId).toBe("healthcare-pediatric-xray-prioritization");
    expect(pneumoniaLab?.source).toBe("public-benchmark");
    const promoStudio = catalog.get("media-promo-studio-lab");
    expect(promoStudio?.demoStatus).toBe("available");
    expect(promoStudio?.industry).toBe("media-creative");
    expect(promoStudio?.workloadType).toBe("content-generation");
  });

  it("loads the detailed retail workflow", async () => {
    const catalog = await CatalogStore.load();
    const courseCase = catalog.getCourseCase("retail-online-order");

    expect(courseCase?.stages.map((stage) => stage.id)).toEqual([
      "input",
      "process",
      "decision",
      "action",
      "outcome",
    ]);
    expect(courseCase?.decisions).toHaveLength(6);
    expect(courseCase?.edges).toHaveLength(15);
    expect(courseCase?.featuredDecisionId).toBe("payment");
  });

  it("loads the detailed fraud workflow", async () => {
    const catalog = await CatalogStore.load();
    const courseCase = catalog.getCourseCase("financial-fraud-detection");

    expect(courseCase?.stages.map((stage) => stage.id)).toEqual([
      "input",
      "process",
      "decision",
      "action",
      "outcome",
    ]);
    expect(courseCase?.decisions).toHaveLength(6);
    expect(courseCase?.featuredDecisionId).toBe("classification");
  });

  it("loads the detailed pediatric chest X-ray workflow", async () => {
    const catalog = await CatalogStore.load();
    const courseCase = catalog.getCourseCase("healthcare-pediatric-xray-prioritization");

    expect(courseCase?.stages.map((stage) => stage.id)).toEqual([
      "input",
      "process",
      "decision",
      "action",
      "outcome",
    ]);
    expect(courseCase?.lanes).toHaveLength(6);
    expect(courseCase?.nodes).toHaveLength(14);
    expect(courseCase?.edges).toHaveLength(16);
    expect(courseCase?.decisions).toHaveLength(7);
    expect(courseCase?.featuredDecisionId).toBe("classification");
  });

  it.each([
    "financial-credit-risk",
    "financial-complaint-routing",
    "manufacturing-predictive-maintenance",
    "manufacturing-procedure-assistant",
    "retail-demand-forecasting",
    "retail-product-recommendations",
  ])(
    "exposes the %s workflow and demo",
    async (caseId) => {
      const catalog = await CatalogStore.load();
      const card = catalog.list().find((item) => item.id === `${caseId}-lab`);
      expect(card?.demoStatus).toBe("available");
      expect(card?.courseCaseId).toBe(caseId);
      expect(catalog.getCourseCase(caseId)?.stages.map((stage) => stage.id)).toEqual([
        "input", "process", "decision", "action", "outcome",
      ]);
    },
  );

  it("links every retained workflow to a comprehensive scenario", async () => {
    const catalog = await CatalogStore.load();
    const labs = catalog.list().filter((item) => item.courseCaseId);

    expect(labs.map((item) => item.id)).toEqual([
      "manufacturing-maintenance-triage",
      "financial-kyc-review",
      "financial-fraud-detection-lab",
      "healthcare-pneumonia-prioritization-lab",
      "healthcare-operations-handoff",
      "retail-online-order-decision-lab",
      "public-service-intake",
      "transportation-fleet-routing",
      "financial-credit-risk-lab",
      "financial-complaint-routing-lab",
      "manufacturing-predictive-maintenance-lab",
      "manufacturing-procedure-assistant-lab",
      "retail-demand-forecasting-lab",
      "retail-product-recommendations-lab",
    ]);

    for (const lab of labs) {
      const courseCase = catalog.getCourseCase(lab.courseCaseId!);
      expect(courseCase, lab.id).toBeDefined();
      expect(courseCase!.lanes.length, lab.id).toBeGreaterThanOrEqual(6);
      expect(courseCase!.nodes.length, lab.id).toBeGreaterThanOrEqual(12);
      expect(courseCase!.edges.length, lab.id).toBeGreaterThanOrEqual(15);
      expect(courseCase!.decisions.length, lab.id).toBeGreaterThanOrEqual(6);
      expect(courseCase!.baseline.length, lab.id).toBeGreaterThanOrEqual(5);
      expect(courseCase!.introduction.context.length, lab.id).toBeGreaterThanOrEqual(40);
      expect(courseCase!.introduction.workflow.length, lab.id).toBeGreaterThanOrEqual(40);
      expect(courseCase!.introduction.startsWhen, lab.id).toBeTruthy();
      expect(courseCase!.introduction.endsWhen, lab.id).toBeTruthy();
    }
  });

  it("shows the three transportation lessons after the fleet case, each as a browser demo", async () => {
    const catalog = await CatalogStore.load();
    expect(catalog.list({ industry: "transportation" }).map((item) => item.id)).toEqual([
      "transportation-fleet-routing",
      "transportation-warehouse-robot-lab",
      "transportation-traffic-signal-lab",
      "transportation-ride-hail-lab",
    ]);
    for (const id of ["transportation-warehouse-robot-lab", "transportation-traffic-signal-lab", "transportation-ride-hail-lab"]) {
      const card = catalog.get(id)!;
      expect(card.demoStatus, id).toBe("available");
      expect(card.courseCaseId, id).toBeUndefined();
      expect(card.capabilities, id).toContain("Reinforcement learning");
    }
    expect(catalog.get("transportation-ride-hail-lab")!.summary).toContain("19.7 million real New York trips");
    expect(catalog.get("transportation-fleet-routing")?.title).toBe("Fleet Routing Decision Workbench");
    expect(catalog.getCourseCase("transportation-fleet-routing")?.title).toBe("One Day of Fleet Dispatch");
  });

  it("shows the three Module 12 agriculture lessons, each as a browser demo", async () => {
    const catalog = await CatalogStore.load();
    expect(catalog.list({ industry: "agriculture" }).map((item) => item.id)).toEqual([
      "agriculture-crop-map-lab",
      "agriculture-water-desk-lab",
      "agriculture-spray-desk-lab",
      "agriculture-water-operations",
    ]);
    for (const id of ["agriculture-crop-map-lab", "agriculture-water-desk-lab", "agriculture-spray-desk-lab", "agriculture-water-operations"]) {
      const card = catalog.get(id)!;
      expect(card.demoStatus, id).toBe("available");
      expect(card.courseCaseId, id).toBeUndefined();
      expect(card.industryLabel, id).toBe("Agriculture & Sustainability");
      expect(card.workflow.nodes.some((node) => node.kind === "human"), id).toBe(true);
    }
    expect(catalog.get("agriculture-crop-map-lab")!.summary).toContain("east of Lubbock");
    expect(catalog.get("agriculture-water-desk-lab")!.capabilities).toContain("Optimization (dynamic programming)");
    expect(catalog.get("agriculture-spray-desk-lab")!.outcomes.join(" ")).toContain("16 of 16");
    expect(catalog.get("agriculture-water-operations")!.patterns).toContain("Draft and sign (human sign-off)");
  });

  it("describes the current classroom retail models without replacing the other labs", async () => {
    const catalog = await CatalogStore.load();
    const forecast = catalog.get("retail-demand-forecasting-lab");
    const recommendations = catalog.get("retail-product-recommendations-lab");
    expect(forecast?.title).toBe("Demand Forecasting with Regression");
    expect(forecast?.architecture.join(" ")).toContain("HistGradientBoostingRegressor");
    expect(JSON.stringify(forecast)).not.toMatch(/newsvendor|residual quantiles|FastAPI forecasting/i);
    expect(recommendations?.title).toBe("Next Best Product");
    expect(recommendations?.summary).toContain("without retraining");
    const workflow = catalog.getCourseCase("retail-demand-forecasting")!;
    const design = workflow.decisions.find((decision) => decision.id === "forecast")!.design!;
    expect(design.method.technique).toContain("HistGradientBoostingRegressor");
    expect(design.metric.technical).toContain("12,194");
    expect(JSON.stringify(workflow)).not.toMatch(/newsvendor|critical ratio|residual quantiles|cost ratio/i);
    const ranking = catalog.getCourseCase("retail-product-recommendations")!;
    expect(ranking.introduction.workflow).toContain("never retrains");
    expect(ranking.decisions.find((decision) => decision.id === "ranking")!.design!.metric.business).toContain("prospective experiment");
    expect(catalog.getCourseCase("manufacturing-predictive-maintenance")).toBeDefined();
  });
});
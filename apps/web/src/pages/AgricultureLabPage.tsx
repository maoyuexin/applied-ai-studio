import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { navigate } from "../router";
import cropMapUrl from "../../../../notebooks/agriculture/backup/crop-map.html?url";
import waterDeskUrl from "../../../../notebooks/agriculture/backup/water-desk.html?url";
import sprayDeskUrl from "../../../../notebooks/agriculture/backup/spray-desk.html?url";

export type AgricultureLab = "crop-map" | "water-desk" | "spray-desk";

// Each lesson is one offline page built in the Module 12 folder and copied here by scripts/sync-agriculture-labs.mjs.
// The page routes on its hash: a step id, or "lab" for the explore / audit tab.
const labs: Record<AgricultureLab, {
  url: string; title: string; eyebrow: string; summary: string; steps: string[]; evidence: string[];
}> = {
  "crop-map": {
    url: cropMapUrl,
    steps: ["job", "sense", "fingerprint", "predict", "works", "year", "early", "decide"],
    title: "Crop Map from Space", eyebrow: "Agriculture · Case 1 · Classification",
    summary: "A 20 km box of cotton country east of Lubbock, seen by Sentinel-2 every few days. A model learns each crop's season of greenness from 2022–2024 and maps 2025, a year it never saw, next to USDA's map. Eight guided steps, then explore any year.",
    evidence: [
      "Real satellite data (Sentinel-2 L2A from Microsoft Planetary Computer) and real labels (USDA Cropland Data Layer), 2022–2025. The labels are themselves a classifier's output: 2023 Texas cotton 88.6% found, 81.5% right.",
      "Map 2025 from 2022–2024: accuracy 65% for the model and for the nearest-typical-curve rule; the model finds 98% of cotton but reports 47% too much cotton area, because farmers planted far less cotton and five times more sorghum in 2025.",
      "A teaching example, not a crop report. Publishing the map is an analyst's decision with a field sample, not a model setting.",
    ],
  },
  "water-desk": {
    url: waterDeskUrl,
    steps: ["job", "demand", "bucket", "desk", "rules", "optimizer", "note", "tradeoff", "decide"],
    title: "Water Desk: Irrigate This Week?", eyebrow: "Agriculture · Case 2 · Prediction and optimization",
    summary: "One real center pivot in the Case 1 box, one well, one season. Pump 0, ½ or 1 inch a week under the 18-inch limit, then compare your plan with two rules of thumb, an optimizer, and a GenAI note to the farmer whose numbers code checks. Nine guided steps, then explore any season.",
    evidence: [
      "Daily weather at the field from gridMET (2015–2025), soil water from NRCS, crop stage from the pivot's satellite greenness, crop water use from FAO-56, prices and costs from Texas A&M AgriLife 2025 budgets, the 18-inch limit from High Plains Water District Rule 5.2(a).",
      "Teaching assumptions, said on the page: 90% of pumped water reaches the roots, the well gives at most 1 inch a week, a straight-line yield rule that is optimistic in deep drought. A teaching model, not irrigation advice.",
      "The farmer notes are 40 recorded runs of gpt-5.6-sol; code checks every number against the facts (40 of 40 pass) and flags 10 weeks for a person to read the reason. Nothing calls a model in class.",
    ],
  },
  "spray-desk": {
    url: sprayDeskUrl,
    steps: ["job", "label", "rules", "agent", "you", "works", "decide"],
    title: "Spray Desk: Can the Crew Spray Now?", eyebrow: "Agriculture · Part B · Agent demo",
    summary: "An agent reads two real pesticide labels, checks real hourly Lubbock weather and the Case 1 crop map next door, and recommends GO, WAIT, CHECK or NO-GO for eight field-days with a crew card in English and Spanish. You are the licensed applicator: approve or reject. Seven guided steps, then the audit log.",
    evidence: [
      "Real labels (Enlist One, EPA Reg. 62719-695; Liberty 280 SL, 7969-448), real hourly wind, gusts and rain at Lubbock airport (ASOS, summer 2025), and the Case 1 model map for the neighbors. The variety traits and the bloom date are teaching assumptions.",
      "Recorded runs of gpt-5.6-sol: 51 of 51 answer-key rules found and 61 of 61 quotes word for word; 16 of 16 agent decisions match the rule check in code; one try asked for the wrong year's weather and still reached the right answer. Nothing calls a model in class.",
      "A teaching example, not spray advice. The label is the law; the agent recommends, the licensed applicator decides.",
    ],
  },
};

const currentHash = (steps: string[]) => {
  const hash = window.location.hash.slice(1);
  return hash === "lab" || steps.includes(hash) ? hash : steps[0];
};

const styles = `
.agriculture-lab { width: 100%; min-width: 0; }
.agriculture-lab .page-back-button { min-height: 44px; }
.agriculture-lab-header { margin: 18px 0; }
.agriculture-lab-header h1 { margin: 4px 0 8px; font-size: 27px; line-height: 1.25; }
.agriculture-lab-header p { margin: 0; max-width: 75ch; color: var(--text-secondary); font-size: 14px; line-height: 1.6; }
.agriculture-lab-evidence { border-block: 1px solid var(--border); margin-bottom: 18px; }
.agriculture-lab-evidence summary { min-height: 44px; padding: 12px 0; cursor: pointer; color: var(--text-secondary); font-size: 13px; }
.agriculture-lab-evidence p { max-width: 95ch; margin: 10px 0; font-size: 14px; line-height: 1.6; color: var(--text-secondary); }
.agriculture-lab-evidence a { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: var(--teal); }
.agriculture-lab-frame { display: block; width: 100%; height: max(820px, calc(100dvh - 260px)); border: 1px solid var(--border); border-radius: 5px; background: var(--surface); }
@media (max-width: 760px) {
  .agriculture-lab-header h1 { font-size: 23px; }
  .agriculture-lab-frame { height: 100dvh; min-height: 660px; }
}
`;

export default function AgricultureLabPage({ lab }: { lab: AgricultureLab }) {
  const info = labs[lab];
  const [hash, setHash] = useState(() => currentHash(info.steps));
  useEffect(() => {
    const update = () => setHash(currentHash(info.steps));
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, [info.steps]);

  return (
    <div className="page agriculture-lab">
      <style>{styles}</style>
      <button className="page-back-button" type="button" onClick={() => navigate("/showcase?industry=agriculture")}>
        <ArrowLeft size={15} aria-hidden="true" /> Industry workflows
      </button>
      <header className="agriculture-lab-header">
        <span className="eyebrow">{info.eyebrow}</span>
        <h1>{info.title}</h1>
        <p>{info.summary}</p>
      </header>
      <details className="agriculture-lab-evidence">
        <summary>Data, assumptions and evidence boundaries</summary>
        {info.evidence.map((line) => <p key={line}>{line}</p>)}
        <p>One standalone offline page running in the browser. No model service is required.</p>
        <a href={`${info.url}#${hash}`} target="_blank" rel="noreferrer">Open the lesson full screen <ExternalLink size={14} aria-hidden="true" /></a>
      </details>
      <iframe key={lab} className="agriculture-lab-frame" title={`${info.title} lesson`} src={`${info.url}#${hash}`} allow="fullscreen" />
    </div>
  );
}

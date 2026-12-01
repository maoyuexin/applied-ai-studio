// Copies the Module 12 agriculture lesson files from the folder they are built in into the Studio, byte for byte:
// three browser lessons (Crop Map, Water Desk, Spray Desk), the executed Crop Map notebook with its offline report,
// and the facts files the lessons are built from.
//   AGRICULTURE_LABS_SOURCE=/path/to/Module_12 node scripts/sync-agriculture-labs.mjs           copy
//   AGRICULTURE_LABS_SOURCE=/path/to/Module_12 node scripts/sync-agriculture-labs.mjs --check   fail if a copy is out of date
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const targetDir = path.join(root, "notebooks/agriculture");

export const labs = [
  { file: "M12_Crop_Map.html", target: "backup/crop-map.html", steps: ["job", "sense", "fingerprint", "predict", "works", "year", "early", "decide"] },
  { file: "M12_Water_Desk.html", target: "backup/water-desk.html", steps: ["job", "demand", "bucket", "desk", "rules", "optimizer", "note", "tradeoff", "decide"] },
  { file: "M12_Spray_Desk.html", target: "backup/spray-desk.html", steps: ["job", "label", "rules", "agent", "you", "works", "decide"] },
];
const notebooks = [{ file: "M12_Notebook_Crop_Map", target: "crop_map" }];
const artifacts = ["cropmap_facts.json", "water_facts.json", "spray_runs.json", "farmer_notes.json"];

const remote = /<(script|link|img)[^>]+(src|href)=["']https?:/i;

function checkPage(name, html) {
  if (!/^<!doctype html>/i.test(html) || !/<\/html>\s*$/i.test(html)) throw new Error(`${name} is not a complete HTML page`);
  if (remote.test(html)) throw new Error(`${name} loads a remote resource`);
}

function checkNotebook(name, text) {
  const cells = JSON.parse(text).cells.filter((cell) => cell.cell_type === "code");
  if (!cells.length || cells.some((cell) => !cell.execution_count)) throw new Error(`${name} is not fully executed`);
  if (cells.some((cell) => (cell.outputs ?? []).some((out) => out.output_type === "error"))) throw new Error(`${name} has an error output`);
}

function plan(sourceDir) {
  return [
    ...labs.map(({ file, target, steps }) => ({
      from: path.join(sourceDir, file), to: target,
      check: (html) => {
        checkPage(file, html);
        for (const step of steps) {
          if (!html.includes(`id: '${step}'`)) throw new Error(`${file} is missing the step '${step}'`);
        }
      },
    })),
    ...notebooks.flatMap(({ file, target }) => [
      { from: path.join(sourceDir, `${file}.ipynb`), to: `${target}.ipynb`, check: (text) => checkNotebook(file, text) },
      { from: path.join(sourceDir, `${file}.html`), to: `backup/${target}.html`, check: (html) => checkPage(`${file}.html`, html) },
    ]),
    ...artifacts.map((name) => ({ from: path.join(sourceDir, "artifacts", name), to: `artifacts/${name}`, check: (text) => JSON.parse(text) })),
  ];
}

const sourceDir = process.env.AGRICULTURE_LABS_SOURCE;
if (!sourceDir) throw new Error("Set AGRICULTURE_LABS_SOURCE to the Module 12 folder that holds the M12_* lesson files.");
const check = process.argv.includes("--check");
for (const { from, to, check: validate } of plan(sourceDir)) {
  const bytes = await readFile(from);
  validate(bytes.toString("utf8"));
  const target = path.join(targetDir, to);
  if (check) {
    const current = await readFile(target).catch(() => null);
    if (!current || !current.equals(bytes)) throw new Error(`${to} is out of date. Run node scripts/sync-agriculture-labs.mjs`);
    console.log(`up to date  ${to}`);
  } else {
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes);
    console.log(`copied      ${path.basename(from)} -> ${to} (${(bytes.length / 1024).toFixed(1)} KB)`);
  }
}

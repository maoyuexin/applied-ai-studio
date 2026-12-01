import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Pause, Play, RotateCcw, Trash2 } from "lucide-react";
import { navigate } from "../router";
import { Panel } from "../cityOps/ui";
import SeasonChart, { Bucket } from "../farmWater/SeasonChart";
import NoteDesk from "../farmWater/NoteDesk";
import { STATUS_TEXT, weekStatus } from "../farmWater/status";
import { FARM, SEASONS, dollars, fmtDay, fmtRecorded, inch, pumpWord, seasonById } from "../farmWater/data";
import { VERDICT_TEXT, loadSigner, saveSigner, signoffFor, useSignoffs } from "../farmWater/record";
import "../cityOps/cityOps.css";
import "../farmWater/farmWater.css";

const SPEEDS: Array<{ value: number; label: string }> = [
  { value: 0.5, label: "1 week · 2 s" },
  { value: 1, label: "1 week · 1 s" },
  { value: 2, label: "2 weeks · 1 s" },
];

function param(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

export default function WaterOperationsPage() {
  const [seasonId, setSeasonId] = useState(() => seasonById(param("season")).id);
  const season = seasonById(seasonId);
  const last = season.weeks.length - 1;
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(0.5);
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [signer, setSignerState] = useState(() => (typeof window === "undefined" ? "" : loadSigner()));
  const setSigner = (name: string) => { setSignerState(name); saveSigner(name); };
  const { entries, sign, clear } = useSignoffs();
  const [clearing, setClearing] = useState(false);
  const position = useRef(0);
  const deskRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("season", season.id);
    window.history.replaceState(window.history.state, "", url);
  }, [season.id]);

  // The season clock: `speed` weeks per real second.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      position.current = Math.min(last, position.current + ((now - previous) / 1000) * speed);
      previous = now;
      const next = Math.floor(position.current);
      setStep((current) => (current === next ? current : next));
      if (position.current >= last) { setPlaying(false); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, last]);

  const seek = useCallback((target: number) => {
    const next = Math.max(0, Math.min(last, Math.round(target)));
    position.current = next;
    setStep(next);
  }, [last]);

  const togglePlay = useCallback(() => {
    if (!playing && step >= last) seek(0);
    else position.current = step;
    setPlaying(!playing);
  }, [playing, step, last, seek]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.code !== "Space" || !target || target.closest("input, textarea, select, button, summary, [contenteditable=true]")) return;
      event.preventDefault();
      togglePlay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay]);

  const pickSeason = (id: string) => {
    if (id === season.id) return;
    setPlaying(false);
    setSeasonId(id);
    position.current = 0;
    setStep(0);
    setSelected(null);
  };
  const jump = (target: number) => { setPlaying(false); seek(target); };

  const week = season.weeks[step];
  const reachedWeeks = useMemo(() => season.weeks.filter((w) => showAll || w.week - 1 <= step), [season, step, showAll]);
  const awaiting = reachedWeeks.filter((w) => ["awaiting", "read"].includes(weekStatus(w, true, signoffFor(entries, season.id, w.week)))).length;
  const toRead = reachedWeeks.filter((w) => weekStatus(w, true, signoffFor(entries, season.id, w.week)) === "read").length;
  const stressed = week.waterLeftIn < week.stressLineIn - 1e-9;
  const plan = season.ledgers.find((l) => l.key === "optimizer")!;
  const seasonOver = step >= last;
  const jumps = [
    { label: `Planting · ${fmtDay(season.weeks[0].start)}`, step: 0 },
    ...season.flaggedWeeks.map((w) => ({ label: `Week ${w} · read the reason`, step: w - 1 })),
    { label: `Last week · ${fmtDay(season.weeks[last].start)}`, step: last },
  ];
  const record = [...entries].reverse();

  const openDesk = () => { deskRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  return (
    <div className="page co-page fw-page">
      <button className="page-back-button" type="button" onClick={() => navigate("/showcase?industry=agriculture")}><ArrowLeft size={15} aria-hidden="true" /> Back to Industry Workflows</button>
      <header className="co-head">
        <div>
          <span className="eyebrow">Agriculture · irrigation operations</span>
          <h1>Pivot Water Operations · {FARM.field.name}</h1>
          <p>One real center pivot near Lubbock, {FARM.field.acres} acres over the Ogallala Aquifer: the soil bucket, the optimizer's weekly plan, and the note to the farmer that a named person signs before it goes out.</p>
        </div>
        <div className="co-storms" role="radiogroup" aria-label="Season">
          {SEASONS.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={s.id === season.id} className={s.id === season.id ? "is-on" : ""} onClick={() => pickSeason(s.id)}>
              <strong>{s.label}</strong>
              <small>planted {fmtDay(s.planted, false)} · {s.weeks.length} weeks · rain that counted {inch(s.totals.rainCountedIn)}</small>
            </button>
          ))}
        </div>
      </header>

      <div className="co-transport">
        <span className="co-replay" title={FARM.about}><span className="co-replay-dot" aria-hidden="true" />Replay · recorded season and notes · no live models</span>
        <div className="co-clock" aria-live="off">
          <span>Week {week.week} of {season.weeks.length}</span>
          <strong>{fmtDay(week.start)}</strong>
          <small>{season.year}</small>
        </div>
        <div className="co-buttons">
          <button type="button" className="co-icon-btn" onClick={() => { setPlaying(false); seek(0); }} aria-label="Restart"><RotateCcw size={15} aria-hidden="true" /></button>
          <button type="button" className="co-play" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}</button>
          <select aria-label="Replay speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
            {SPEEDS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <div className="co-scrub">
          <input type="range" min={0} max={last} step={1} value={step} aria-label="Season week" aria-valuetext={`Week ${week.week}, ${fmtDay(week.start)}`}
            onChange={(e) => { setPlaying(false); seek(Number(e.target.value)); }} />
          <div className="co-ticks" aria-hidden="true">
            {season.flaggedWeeks.map((w) => <i key={w} className="is-alert" style={{ left: `${((w - 1) / last) * 100}%` }} title={`Week ${w} · a person should read the reason`} />)}
          </div>
        </div>
        <select className="co-jump" aria-label="Jump to" value="" onChange={(e) => { if (e.target.value !== "") jump(Number(e.target.value)); }}>
          <option value="">Jump to…</option>
          {jumps.map((j) => <option key={`${j.label}-${j.step}`} value={j.step}>{j.label}</option>)}
        </select>
      </div>

      <section className="co-kpis" aria-label="Status this week">
        <div className={stressed ? "is-major" : ""}>
          <span>Water left in the root zone</span>
          <strong>{inch(week.waterLeftIn)}</strong>
          <small>{stressed ? `below the ${inch(week.stressLineIn)} stress line` : `stress line ${inch(week.stressLineIn)} · bucket ${inch(FARM.field.bucketIn)}`}</small>
        </div>
        <div>
          <span>This week's forecast</span>
          <strong>{inch(week.forecastNeedIn)} need</strong>
          <small>rain that counts {inch(week.forecastRainIn)} · typical weather, not a storm forecast</small>
        </div>
        <div className={week.allowanceLeftIn <= 2 ? "is-watch" : ""}>
          <span>Allowance left</span>
          <strong>{inch(week.allowanceLeftIn)}</strong>
          <small>of {FARM.field.allowanceIn} in. this year · pumped {inch(week.pumpedSoFarIn)} · {dollars(week.spentSoFar)} spent</small>
        </div>
        <div className="is-watch">
          <span>Optimizer says</span>
          <strong>Pump {pumpWord(week.pumpIn)}</strong>
          <small>re-planned this Monday with typical weather ahead</small>
        </div>
        <button type="button" className={awaiting ? "is-alert" : ""} onClick={openDesk}>
          <span>Notes awaiting sign-off</span>
          <strong>{awaiting}</strong>
          <small>{awaiting ? `${toRead} flagged to read the reason · open the desk` : "none waiting"}</small>
        </button>
      </section>

      <div className="fw-main">
        <Panel eyebrow="The season so far" title={`Water left in the root zone · ${season.label}`}>
          <SeasonChart season={season} step={step} />
        </Panel>
        <div className="fw-side">
          <Panel eyebrow="This week" title={`Week ${week.week} · ${week.stage}`}>
            <div className="fw-week">
              <Bucket waterLeftIn={week.waterLeftIn} stressLineIn={week.stressLineIn} />
              <dl>
                <dt>Water left</dt><dd className={stressed ? "is-stressed" : ""}>{inch(week.waterLeftIn)}</dd>
                <dt>Stress line</dt><dd>{inch(week.stressLineIn)}</dd>
                <dt>Crop need (forecast)</dt><dd>{inch(week.forecastNeedIn)}</dd>
                <dt>Rain (forecast)</dt><dd>{inch(week.forecastRainIn)}</dd>
                <dt>Optimizer: pump</dt><dd className="is-plan">{pumpWord(week.pumpIn)}</dd>
                <dt>Pumped so far</dt><dd>{inch(week.pumpedSoFarIn)}</dd>
                <dt>Stressed days so far</dt><dd className={week.stressDaysSoFar ? "is-stressed" : ""}>{week.stressDaysSoFar}</dd>
              </dl>
            </div>
          </Panel>
          <Panel eyebrow="Three ledgers" title={seasonOver ? "Season result at the 18-inch limit" : "Money, water and risk so far"}>
            <div className="fw-three">
              <div className="is-money"><span>Money</span><strong>{seasonOver ? `${dollars(plan.returnPerAcre)} / acre` : dollars(week.spentSoFar)}</strong><small>{seasonOver ? `${plan.lintLb} lb lint, after pumping and harvest costs` : "spent on pumping so far"}</small></div>
              <div className="is-water"><span>Environment</span><strong>{inch(seasonOver ? plan.pumpedIn : week.pumpedSoFarIn)}</strong><small>{seasonOver ? `${plan.pivotAcreFeet} acre-feet from the aquifer` : "aquifer water pumped so far"}</small></div>
              <div className="is-risk"><span>Risk</span><strong>{seasonOver ? plan.stressDays : week.stressDaysSoFar} days</strong><small>{seasonOver ? "the crop was stressed" : "the crop has been stressed"}</small></div>
            </div>
            <table className="fw-ledgers">
              <thead><tr><th>Plan</th><th>Return / acre</th><th>Pumped</th><th>Stressed</th></tr></thead>
              <tbody>
                {season.ledgers.map((l) => (
                  <tr key={l.key} className={l.key === "optimizer" ? "is-plan" : l.key === "perfect" ? "is-perfect" : ""}>
                    <td>{l.label}</td><td>{dollars(l.returnPerAcre)}</td><td>{inch(l.pumpedIn)}</td><td>{l.stressDays} d</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="co-dim">Whole-season results from the Water Desk facts. The optimizer is only as good as its forecast: the perfect-forecast row is the best that could have been done.</p>
          </Panel>
        </div>
      </div>

      <div ref={deskRef}>
        <NoteDesk season={season} step={step} showAll={showAll} setShowAll={setShowAll} selected={selected} setSelected={setSelected} onJump={jump}
          entries={entries} sign={sign} signer={signer} setSigner={setSigner} />
      </div>

      <Panel eyebrow="Sign-off record" title="Every decision at this desk, newest first"
        aside={record.length > 0 && (clearing ? (
          <div className="co-row">
            <button type="button" className="co-btn danger" onClick={() => { clear(); setClearing(false); }}>Clear the record</button>
            <button type="button" className="co-btn" onClick={() => setClearing(false)}>Cancel</button>
          </div>
        ) : <button type="button" className="co-btn" onClick={() => setClearing(true)}><Trash2 size={14} aria-hidden="true" /> Clear…</button>)}>
        <p className="co-dim co-log-note">The record lives in this browser only. Each entry names who decided, which week, and what changed.</p>
        {record.length === 0 ? <p className="co-empty">Nothing signed yet. Play the season and sign the first note.</p> : (
          <ol className="co-log">
            {record.map((e) => {
              const s = seasonById(e.seasonId);
              const w = s.weeks[e.week - 1];
              return (
                <li key={e.id} className={e.verdict === "hold" ? "is-warning" : e.verdict === "edit" ? "is-watch" : "is-ok"}>
                  <time>{fmtRecorded(e.at)}</time>
                  <span className="co-source is-alerts">{s.label.split(" ")[0]} · week {e.week}</span>
                  <div>
                    <strong>{VERDICT_TEXT[e.verdict]} · {e.signer} · pump {pumpWord(w.pumpIn)} the week of {fmtDay(w.start, false)}</strong>
                    {e.note && <p>Note: {e.note}</p>}
                    {e.edits && <p>Edited: “{e.edits.en}”</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <p className="fw-record-foot">
          <span>{FARM.writer.pass} of {FARM.writer.notes} recorded notes passed every number check</span>
          <span>{FARM.writer.flagged} of {FARM.writer.notes} weeks flagged for a person to read the reason</span>
          <span>Notes recorded {FARM.writer.recordedAt.slice(0, 10)} with {FARM.writer.model} through the {FARM.writer.provider}</span>
        </p>
      </Panel>

      <footer className="co-about">{FARM.about} Status labels: {Object.values(STATUS_TEXT).join(" · ")}.</footer>
    </div>
  );
}

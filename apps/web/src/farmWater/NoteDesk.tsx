import { useState } from "react";
import { Check, Pencil, PhoneCall, Play } from "lucide-react";
import { NotSent, Panel } from "../cityOps/ui";
import { FACT_ROWS, FARM, fmtDay, fmtRecorded, inch, markNumbers, numbersIn, pumpWord, type Season, type Week } from "./data";
import { VERDICT_TEXT, signoffFor, type Signoff, type Verdict } from "./record";
import { STATUS_TEXT, weekStatus } from "./status";

interface Props {
  season: Season;
  step: number;
  showAll: boolean;
  setShowAll: (value: boolean) => void;
  selected: number | null;
  setSelected: (week: number) => void;
  onJump: (step: number) => void;
  entries: Signoff[];
  sign: (entry: Omit<Signoff, "id" | "at">) => Signoff;
  signer: string;
  setSigner: (name: string) => void;
}

export default function NoteDesk({ season, step, showAll, setShowAll, selected, setSelected, onJump, entries, sign, signer, setSigner }: Props) {
  const reached = (w: Week) => showAll || w.week - 1 <= step;
  const statusOf = (w: Week) => weekStatus(w, reached(w), signoffFor(entries, season.id, w.week));
  const current = season.weeks.find((w) => w.week === selected)
    ?? season.weeks.find((w) => reached(w) && ["awaiting", "read"].includes(statusOf(w)))
    ?? season.weeks[Math.min(step, season.weeks.length - 1)];
  const signed = season.weeks.filter((w) => ["approve", "edit", "hold"].includes(statusOf(w))).length;

  return (
    <div className="co-desk fw-desk">
      <aside className="co-queue" aria-label="Weekly notes">
        <header className="co-queue-head">
          <div>
            <span className="co-eyebrow">Notes to the farmer · {season.label}</span>
            <strong>Sign-off desk</strong>
          </div>
          <label className="co-check"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Show all</label>
        </header>
        <div className="co-queue-group">
          {season.weeks.map((w) => {
            const status = statusOf(w);
            return (
              <button key={w.week} type="button" className={`co-queue-item${current?.week === w.week ? " is-active" : ""}`}
                onClick={() => setSelected(w.week)} aria-current={current?.week === w.week}>
                <span className="co-queue-time">Week {w.week} · {fmtDay(w.start)}</span>
                <strong>Pump {pumpWord(w.pumpIn)}{status === "upcoming" ? "" : ` · ${inch(w.waterLeftIn)} left`}</strong>
                <span className={`fw-status is-${status}`}>{STATUS_TEXT[status]}</span>
              </button>
            );
          })}
        </div>
        <footer className="co-queue-foot">
          <p className="co-dim">{signed} of {season.weeks.length} weeks signed · {season.flaggedWeeks.length} flagged for a person to read the reason</p>
        </footer>
      </aside>
      <div className="co-desk-main">
        {current ? (
          reached(current)
            ? <NoteCard key={`${season.id}-${current.week}`} season={season} week={current} signoff={signoffFor(entries, season.id, current.week)} sign={sign} signer={signer} setSigner={setSigner} />
            : (
              <Panel eyebrow={`Week ${current.week} of ${season.weeks.length} · ${fmtDay(current.start)}`} title="Upcoming week">
                <div className="co-upcoming">
                  <p>This note reaches the desk in <b>week {current.week}</b> of the replay. Its facts and text stay hidden until then.</p>
                  <div className="co-row">
                    <button type="button" className="co-btn primary" onClick={() => onJump(current.week - 1)}><Play size={14} aria-hidden="true" /> Jump to week {current.week}</button>
                    <button type="button" className="co-btn" onClick={() => setShowAll(true)}>Show all weeks now</button>
                  </div>
                </div>
              </Panel>
            )
        ) : <p className="co-empty">No week selected.</p>}
      </div>
    </div>
  );
}

function NoteCard({ season, week, signoff, sign, signer, setSigner }: {
  season: Season; week: Week; signoff: Signoff | null; sign: Props["sign"]; signer: string; setSigner: (name: string) => void;
}) {
  const note = week.note;
  const [editing, setEditing] = useState(false);
  const [en, setEn] = useState(signoff?.edits?.en ?? note?.en ?? "");
  const [es, setEs] = useState(signoff?.edits?.es ?? note?.es ?? "");
  const [reason, setReason] = useState("");
  const [need, setNeed] = useState<"signer" | "reason" | null>(null);
  const status = weekStatus(week, true, signoff);
  const review = note?.reasonFlag ? FARM.reasonReview[note.reasonFlag] : null;
  const said = note ? numbersIn(`${note.en} ${note.es}`) : [];

  const decide = (verdict: Verdict) => {
    if (!signer.trim()) { setNeed("signer"); return; }
    if (verdict === "hold" && !reason.trim()) { setNeed("reason"); return; }
    sign({
      seasonId: season.id, week: week.week, verdict, signer: signer.trim(), note: reason.trim(),
      edits: verdict === "edit" ? { en, es } : undefined,
    });
    setEditing(false); setReason(""); setNeed(null);
  };

  return (
    <div className="co-request">
      <Panel eyebrow={`Week ${week.week} of ${season.weeks.length} · ${fmtDay(week.start)} to ${fmtDay(week.end)} · ${week.stage}`}
        title={`The optimizer says: pump ${pumpWord(week.pumpIn)} this week`}
        aside={<span className={`fw-status is-${status}`}>{STATUS_TEXT[status]}</span>}>
        <div className="fw-facts">
          <table className="co-table fw-facts-table">
            <caption className="co-eyebrow">What the writer was given</caption>
            <thead><tr><th>Fact</th><th>Value</th><th>In the note</th></tr></thead>
            <tbody>
              {FACT_ROWS.map((row) => {
                const v = week[row.key] as number;
                return (
                  <tr key={row.key} className={row.new ? "is-new" : ""}>
                    <td>{row.label}</td>
                    <td className="co-mono">{inch(v)}</td>
                    <td className="co-mono">{said.some((s) => Math.abs(s - v) < 1e-6) ? "✓" : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="co-dim">Crop stage: {week.stage}. Season allowance: {FARM.field.allowanceIn} inches. The well gives at most {FARM.field.wellInPerWeek} inch a week.</p>
        </div>
      </Panel>

      {note ? (
        <section className="co-draft fw-note">
          <header className="co-draft-head">
            <div>
              <span className="co-eyebrow">AI-written draft</span>
              <strong className="co-mono">{FARM.writer.model} · {note.seconds.toFixed(1)} s</strong>
              <span className={`co-chip ${note.check.ok ? "is-ok" : "is-warn"}`}>{note.check.ok ? "Every number is one of the facts (EN and ES)" : `Numbers not in the facts: ${note.check.unknown.join(", ")}`}</span>
              {review && <span className="co-chip is-warn">A person should read the reason</span>}
            </div>
          </header>
          {(["en", "es"] as const).map((lang) => {
            const text = lang === "en" ? en : es;
            const original = lang === "en" ? note.en : note.es;
            const wasEdited = !editing && signoff?.edits && signoff.edits[lang] !== original;
            return (
              <div key={lang} className={`co-message fw-bubble is-${lang}`}>
                <div className="co-message-head">
                  <span>{lang === "en" ? "English" : "Español"}</span>
                  <span className="co-dim">{note.check.words[lang === "en" ? 0 : 1]} words</span>
                  <NotSent />
                </div>
                {editing ? (
                  <textarea lang={lang} aria-label={`${lang === "en" ? "English" : "Spanish"} note`} rows={4} value={text}
                    onChange={(e) => (lang === "en" ? setEn(e.target.value) : setEs(e.target.value))} />
                ) : (
                  <p className="co-message-text" lang={lang}>
                    {wasEdited ? <><s>{original}</s><br /><b>{signoff!.edits![lang]}</b></>
                      : markNumbers(original, note.allowed).map((span, i) => (span.mark ? <mark key={i} className={`fw-mark is-${span.mark}`}>{span.text}</mark> : <span key={i}>{span.text}</span>))}
                  </p>
                )}
              </div>
            );
          })}
          <p className="co-dim">Green = a number from the facts table. Red would be a number the writer made up. Code checked this before it reached the desk.</p>

          <div className={`fw-reason${review ? " is-flagged" : ""}`}>
            <span className="co-eyebrow">What only a person can check</span>
            {review ? (
              <>
                <p><b>{review.question}</b></p>
                <p className="co-dim"><b>Our read:</b> {review.ours}</p>
              </>
            ) : <p>Code found nothing surprising in this week's plan. Read the note anyway: does its reason match the plan?</p>}
          </div>

          {signoff && (
            <div className={`co-signoff fw-signoff is-${signoff.verdict}`}>
              <b>{VERDICT_TEXT[signoff.verdict]}</b> · signed by {signoff.signer} · {fmtRecorded(signoff.at)}
              {signoff.note && <p>Note: {signoff.note}</p>}
            </div>
          )}

          <div className="co-sign fw-sign">
            <div className="fw-field">
              <label htmlFor="fw-signer">Signed by{need === "signer" && <span className="co-over"> · a name is required</span>}</label>
              <input id="fw-signer" value={signer} onChange={(e) => { setSigner(e.target.value); setNeed(null); }} placeholder="Your name (the record names who decided)" />
            </div>
            <div className="fw-field">
              <label htmlFor={`fw-reason-${week.week}`}>{signoff ? "Change the decision · note" : "Decision note"}{need === "reason" && <span className="co-over"> · a note is required to hold</span>}</label>
              <input id={`fw-reason-${week.week}`} value={reason} onChange={(e) => { setReason(e.target.value); setNeed(null); }} placeholder="Why (required to hold)" />
            </div>
            <div className="co-row">
              {editing ? (
                <>
                  <button type="button" className="co-btn primary" onClick={() => decide("edit")}><Check size={14} aria-hidden="true" /> Approve with edits</button>
                  <button type="button" className="co-btn" onClick={() => { setEditing(false); setEn(signoff?.edits?.en ?? note.en); setEs(signoff?.edits?.es ?? note.es); }}>Cancel edits</button>
                </>
              ) : (
                <>
                  <button type="button" className="co-btn good" onClick={() => decide("approve")}><Check size={14} aria-hidden="true" /> Approve as written</button>
                  <button type="button" className="co-btn" onClick={() => setEditing(true)}><Pencil size={14} aria-hidden="true" /> Edit</button>
                  <button type="button" className="co-btn danger" onClick={() => decide("hold")}><PhoneCall size={14} aria-hidden="true" /> Hold, call the farmer</button>
                </>
              )}
            </div>
            <p className="co-dim">Nothing is sent. Your decision, your name and any edits are the record. A held note means a person calls the farmer instead.</p>
          </div>
        </section>
      ) : <p className="co-empty">No note was recorded for this week.</p>}
    </div>
  );
}

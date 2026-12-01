import { useState, type PointerEvent } from "react";
import { useWidth } from "../cityOps/hooks";
import { FARM, dayOfMonth, fmtDay, inch, monthOf, type Season } from "./data";

const pathOf = (points: Array<[number, number]>) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");

/** Water left in the root zone, day by day up to the clock, with the stress line, daily rain and the optimizer's weekly pumping. */
export default function SeasonChart({ season, step }: { season: Season; step: number }) {
  const { ref, width } = useWidth<HTMLDivElement>(720);
  const [hover, setHover] = useState<number | null>(null);
  const narrow = width < 560;
  const height = narrow ? 300 : 360;
  const m = { l: 40, r: 12, t: 22, b: 24 };
  const top2 = height - 96;      // rain and pumping strip
  const ph = top2 - 34 - m.t;    // water panel height
  const days = season.days;
  const n = days.length;
  const bucket = FARM.field.bucketIn;
  const x = (i: number) => m.l + (i / Math.max(1, n - 1)) * (width - m.l - m.r);
  const y = (v: number) => m.t + (1 - Math.max(0, Math.min(bucket, v)) / bucket) * ph;
  const y2 = (v: number) => top2 + (height - m.b - top2) * (1 - Math.min(2, v) / 2);
  const weekOf = (i: number) => season.weeks.findIndex((w) => days[i].date >= w.start && days[i].date <= w.end);
  const lastDay = step >= season.weeks.length - 1 ? n - 1 : Math.max(0, days.findIndex((d) => d.date === season.weeks[step].start));
  const water = days.slice(0, lastDay + 1).map((d, i) => [x(i), y(d.waterLeftIn)] as [number, number]);
  const stress = days.map((d, i) => [x(i), y(d.stressLineIn)] as [number, number]);
  const months = days.map((d, i) => (dayOfMonth(d.date) === 1 ? i : -1)).filter((i) => i >= 0);

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const i = Math.round(((event.clientX - box.left - m.l) / (width - m.l - m.r)) * (n - 1));
    setHover(i >= 0 && i <= lastDay ? i : null);
  };
  const hv = hover !== null ? days[hover] : null;

  return (
    <div ref={ref} className="co-chart fw-chart">
      <svg width={width} height={height} role="img" aria-label={`Water left in the root zone, ${season.label}`} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <text className="fw-chart-title" x={m.l} y={m.t - 8}>water the crop can still use, inches (full bucket at top)</text>
        {[0, 2, 4, 6, 8].filter((v) => v <= bucket).map((v) => (
          <g key={v}>
            <line className="co-grid" x1={m.l} x2={width - m.r} y1={y(v)} y2={y(v)} />
            <text className="co-axis" x={m.l - 6} y={y(v) + 3.5} textAnchor="end">{v}</text>
          </g>
        ))}
        <path className="fw-stress-fill" d={`${pathOf(stress)} L${x(n - 1).toFixed(1)},${y(0).toFixed(1)} L${x(0).toFixed(1)},${y(0).toFixed(1)} Z`} />
        <path className="fw-stress-line" d={pathOf(stress)} />
        {!narrow && <text className="fw-stress-label" x={m.l + 6} y={y(days[0].stressLineIn) + 14}>below the red line the crop is stressed</text>}
        {Object.entries(season.dates).filter(([k]) => k !== "plant").map(([key, date]) => {
          const i = days.findIndex((d) => d.date >= date);
          if (i < 0) return null;
          const label = key === "green_up" ? "green-up" : key === "full" ? "full cover" : key === "senesce" ? "fading" : "end";
          return (
            <g key={key}>
              <line className="fw-stage" x1={x(i)} x2={x(i)} y1={m.t} y2={top2 - 34} />
              {!narrow && <text className="co-axis" x={x(i) + 3} y={m.t + 10}>{label}</text>}
            </g>
          );
        })}
        <path className="fw-water" d={pathOf(water)} />
        {water.length > 0 && <circle className="co-now-dot" cx={water.at(-1)![0]} cy={water.at(-1)![1]} r={4.5} />}
        <line className="co-now" x1={x(lastDay)} x2={x(lastDay)} y1={m.t - 4} y2={height - m.b} />

        <text className="fw-chart-title" x={m.l} y={top2 - 8}>rain (blue, each day) and the optimizer's pumping (orange, each week), inches</text>
        <line className="co-grid" x1={m.l} x2={width - m.r} y1={y2(0)} y2={y2(0)} />
        {days.map((d, i) => (i <= lastDay && d.rainIn > 0.02 ? <rect key={d.date} className="fw-rain" x={x(i) - 1} width={2.4} y={y2(d.rainIn)} height={y2(0) - y2(d.rainIn)} /> : null))}
        {season.weeks.map((w, k) => {
          if (!w.pumpIn || k > step) return null;
          const a = days.findIndex((d) => d.date === w.start);
          const b = days.findIndex((d) => d.date === w.end);
          if (a < 0 || b < 0) return null;
          return <rect key={w.week} className="fw-pump" x={x(a) + 1} width={Math.max(2, x(b) - x(a) - 2)} y={y2(w.pumpIn)} height={y2(0) - y2(w.pumpIn)} rx={1.5} />;
        })}
        {months.map((i) => (
          <g key={i}>
            <line className="co-grid" x1={x(i)} x2={x(i)} y1={height - m.b - 6} y2={height - m.b - 2} />
            <text className="co-axis" x={x(i) + 3} y={height - m.b + 10}>{monthOf(days[i].date)}</text>
          </g>
        ))}
        {hover !== null && <line className="co-hover" x1={x(hover)} x2={x(hover)} y1={m.t} y2={height - m.b} />}
      </svg>
      <div className="co-chart-foot">
        {hv ? (
          <span className="co-readout">
            <b>{fmtDay(hv.date)}</b> · week {weekOf(hover!) + 1} · water left {inch(hv.waterLeftIn)} · rain {inch(hv.rainIn)}{hv.stressed ? " · crop stressed" : ""}
          </span>
        ) : (
          <span className="co-legend">
            <span><i className="co-key fw-key-water" />Water left (optimizer's plan)</span>
            <span><i className="co-key fw-key-stress" />Stress line</span>
            <span><i className="co-key fw-key-rain" />Rain</span>
            <span><i className="co-key fw-key-pump" />Pumping</span>
          </span>
        )}
      </div>
    </div>
  );
}

/** The bucket: water left (top = full) against the stress line. */
export function Bucket({ waterLeftIn, stressLineIn }: { waterLeftIn: number; stressLineIn: number }) {
  const bucket = FARM.field.bucketIn;
  const width = 120, height = 190, top = 12, bx = 22, bw = width - 44, bh = height - top - 10;
  const yOf = (v: number) => top + (1 - Math.max(0, Math.min(bucket, v)) / bucket) * bh;
  const stressed = waterLeftIn < stressLineIn - 1e-9;
  return (
    <svg className="fw-bucket" width={width} height={height} role="img" aria-label={`Root-zone water ${inch(waterLeftIn)} of ${inch(bucket)}; stress line ${inch(stressLineIn)}`}>
      <rect x={bx} y={top} width={bw} height={bh} rx={8} className="fw-bucket-wall" />
      <rect x={bx + 2} y={yOf(waterLeftIn)} width={bw - 4} height={Math.max(0, height - 10 - yOf(waterLeftIn) - 2)} rx={6} className={`fw-bucket-water${stressed ? " is-stressed" : ""}`} />
      <line x1={bx - 8} x2={bx + bw + 8} y1={yOf(stressLineIn)} y2={yOf(stressLineIn)} className="fw-stress-line" />
      <text x={width / 2} y={yOf(waterLeftIn) + 18} textAnchor="middle" className="fw-bucket-text">{waterLeftIn >= 0.9 ? inch(waterLeftIn) : ""}</text>
    </svg>
  );
}

import { PatientInput } from "../types";

interface ClinicalRadarSvgProps {
  patient: PatientInput;
}

const AXES: {
  key: keyof PatientInput;
  label: string;
  min: number;
  max: number;
  median: number;
}[] = [
  { key: "age", label: "ÂGE", min: 29, max: 77, median: 55.5 },
  { key: "trtbps", label: "PAS", min: 94, max: 200, median: 130 },
  { key: "chol", label: "CHOL", min: 126, max: 564, median: 240.5 },
  { key: "thalachh", label: "FC MAX", min: 71, max: 202, median: 152.5 },
  { key: "oldpeak", label: "OLDPEAK", min: 0, max: 6.2, median: 0.8 },
  { key: "caa", label: "CAA", min: 0, max: 4, median: 0 },
];

function clamp01(v: number) {
  return Math.max(0.08, Math.min(1, v));
}

export function ClinicalRadarSvg({ patient }: ClinicalRadarSvgProps) {
  const cx = 140;
  const cy = 128;
  const maxR = 86;
  const n = AXES.length;

  const getPoint = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / n - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const patientPoints = AXES.map((axis, i) => {
    const ratio = clamp01((patient[axis.key] - axis.min) / (axis.max - axis.min));
    return getPoint(i, ratio);
  });

  const medianPoints = AXES.map((axis, i) => {
    const ratio = clamp01((axis.median - axis.min) / (axis.max - axis.min));
    return getPoint(i, ratio);
  });

  const toPath = (pts: { x: number; y: number }[]) =>
    pts.map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ") + " Z";

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 280 256"
        className="w-full max-w-[280px] h-auto"
        role="img"
        aria-label="Radar de calibration clinique du patient"
      >
        {[0.25, 0.5, 0.75, 1].map((ring) => {
          const pts = AXES.map((_, i) => getPoint(i, ring));
          return (
            <path
              key={ring}
              d={toPath(pts)}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="1"
            />
          );
        })}

        {AXES.map((axis, i) => {
          const outer = getPoint(i, 1);
          const labelPt = getPoint(i, 1.2);
          return (
            <g key={axis.key}>
              <line
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-500 text-[9.5px] font-mono font-medium"
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        <path
          d={toPath(medianPoints)}
          fill="rgba(148, 163, 184, 0.14)"
          stroke="#94a3b8"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />

        <path
          d={toPath(patientPoints)}
          fill="rgba(2, 132, 199, 0.18)"
          stroke="#0284c7"
          strokeWidth="2"
        />

        {patientPoints.map((pt, i) => (
          <circle
            key={AXES[i].key}
            cx={pt.x}
            cy={pt.y}
            r="3.2"
            fill="#0284c7"
            stroke="#ffffff"
            strokeWidth="1.2"
          />
        ))}
      </svg>

      <div className="flex items-center gap-4 text-[11px] text-slate-500 mt-1">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-0.5 bg-sky-600" />
          Patient saisi
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-0.5 border-t border-dashed border-slate-400" />
          Médiane cohorte
        </span>
      </div>
    </div>
  );
}

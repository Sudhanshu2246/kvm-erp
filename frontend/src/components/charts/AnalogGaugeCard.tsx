import type { ReactNode } from 'react';
import { classNames } from '@/utils/helpers';

export interface GaugeStatItem {
  label: string;
  value: string | number;
}

export interface AnalogGaugeCardProps {
  title: string;
  subtitle?: string;
  percentage: number;
  centerLabel?: string;
  odometerLabel?: string;
  odometerValue: string;
  stats?: GaugeStatItem[];
  tone?: 'green' | 'amber' | 'navy';
  badge?: ReactNode;
  className?: string;
}

const TONE_HEX = {
  green: '#2f6b4f',
  amber: '#a5761f',
  navy: '#35598f',
};

export function AnalogGaugeCard({
  title,
  subtitle,
  percentage,
  centerLabel = 'Target achieved',
  odometerLabel,
  odometerValue,
  stats = [],
  tone = 'green',
  badge,
  className,
}: AnalogGaugeCardProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(percentage)));
  // Sweep from -85deg (0%) to +85deg (100%)
  const angle = -85 + (clamped / 100) * 170;
  const accentHex = TONE_HEX[tone];
  const arcLen = 264; // approx pi * 84
  const dashOffset = arcLen - (clamped / 100) * arcLen;

  const chars = odometerValue.split('');

  return (
    <div
      className={classNames(
        'sk-card tk-screwed flex flex-col justify-between gap-4',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 px-1">
        <div>
          <p className="label-cap">{title}</p>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[var(--muted)]">{subtitle}</p>
          )}
        </div>
        {badge}
      </div>

      <div className="gauge-bezel">
        <div className="gauge-dial-wrap">
          <svg
            viewBox="0 0 224 128"
            className="h-full w-full overflow-visible"
            aria-label={`${title}: ${clamped}%`}
          >
            <defs>
              <linearGradient id={`gaugeArc-${tone}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#c7a45c" />
                <stop offset="55%" stopColor={accentHex} />
                <stop offset="100%" stopColor="#1f4c37" />
              </linearGradient>
            </defs>

            {/* Recessed Dial Track */}
            <path
              d="M 28 112 A 84 84 0 0 1 196 112"
              fill="none"
              stroke="rgba(96, 74, 50, 0.18)"
              strokeWidth="12"
              strokeLinecap="round"
            />

            {/* Active Progress Arc */}
            <path
              d="M 28 112 A 84 84 0 0 1 196 112"
              fill="none"
              stroke={`url(#gaugeArc-${tone})`}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={arcLen}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
            />

            {/* Calibration Tick Marks */}
            {[0, 25, 50, 75, 100].map((tick) => {
              const rad = ((-180 + (tick / 100) * 180) * Math.PI) / 180;
              const x1 = 112 + Math.cos(rad) * 66;
              const y1 = 112 + Math.sin(rad) * 66;
              const x2 = 112 + Math.cos(rad) * 74;
              const y2 = 112 + Math.sin(rad) * 74;
              return (
                <line
                  key={tick}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="rgba(96, 74, 50, 0.45)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              );
            })}

            {/* Brass/Crimson Analog Needle */}
            <g
              className="gauge-needle"
              style={{ transform: `rotate(${angle}deg)` }}
            >
              <polygon
                points="110,112 114,112 112,38"
                fill="#a6402f"
              />
            </g>

            {/* Brass Center Pivot Cap */}
            <circle cx="112" cy="112" r="9" fill="#c7a45c" stroke="#6b4f1c" strokeWidth="1.5" />
            <circle cx="112" cy="112" r="4" fill="#4a3410" />
          </svg>
        </div>

        <div className="mt-1 text-center">
          <p className="font-heading text-3xl font-bold leading-none text-[var(--ink)] tabular-nums">
            {clamped}%
          </p>
          <p className="mt-1 text-[11px] font-medium text-[var(--muted)]">
            {centerLabel}
          </p>
        </div>

        {/* Mechanical Odometer */}
        <div className="mt-3 flex flex-col items-center gap-1">
          {odometerLabel && (
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
              {odometerLabel}
            </span>
          )}
          <div className="odometer" aria-label={odometerValue}>
            {chars.map((ch, idx) =>
              ch === ',' || ch === '.' || ch === '₹' || ch === ' ' ? (
                <span key={`${idx}-${ch}`} className="odometer-sep">
                  {ch}
                </span>
              ) : (
                <span key={`${idx}-${ch}`} className="odometer-digit">
                  {ch}
                </span>
              )
            )}
          </div>
        </div>
      </div>

      {stats.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5">
          {stats.map((st) => (
            <div key={st.label} className="sk-well rounded-xl px-3 py-2">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                {st.label}
              </p>
              <p className="mt-0.5 font-heading text-base font-bold text-[var(--ink)] tabular-nums">
                {st.value}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

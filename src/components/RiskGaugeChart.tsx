import { useEffect, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { prefersReducedMotion } from '../utils/scrollAnimations';

interface RiskGaugeChartProps {
  score: number;
  label: string;
}

export function getRiskGaugeColor(score: number): {
  fill: string;
  textClass: string;
  tierLabel: string;
} {
  if (score >= 70) {
    return {
      fill: '#DC2626', // Red for high risk
      textClass: 'text-[#B91C1C] dark:text-[#FCA5A5]',
      tierLabel: 'High Risk',
    };
  }
  if (score >= 35) {
    return {
      fill: '#D97706', // Orange/Amber for medium risk
      textClass: 'text-[#B45309] dark:text-[#FCD34D]',
      tierLabel: 'Medium Risk',
    };
  }
  return {
    fill: '#16A34A', // Green for low risk
    textClass: 'text-[#15803D] dark:text-[#86EFAC]',
    tierLabel: 'Low Risk',
  };
}

export function RiskGaugeChart({ score, label }: RiskGaugeChartProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const [displayScore, setDisplayScore] = useState(() =>
    prefersReducedMotion() ? clamped : 0
  );

  useEffect(() => {
    if (prefersReducedMotion()) {
      setDisplayScore(clamped);
      return;
    }

    let rafId = 0;
    const duration = 700;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(clamped * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [clamped]);

  const { fill, textClass, tierLabel } = getRiskGaugeColor(clamped);
  const gaugeData = [
    { name: 'Risk', value: Math.max(2, displayScore) },
    { name: 'Remaining', value: Math.max(0, 100 - Math.max(2, displayScore)) },
  ];

  return (
    <div
      className="relative flex flex-col items-center justify-center w-44 h-28 shrink-0"
      aria-label={`${label}: ${clamped} out of 100 (${tierLabel})`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={gaugeData}
            dataKey="value"
            startAngle={180}
            endAngle={0}
            cx="50%"
            cy="82%"
            innerRadius={48}
            outerRadius={66}
            stroke="none"
            isAnimationActive={false}
          >
            <Cell fill={fill} />
            <Cell fill="rgba(148, 163, 184, 0.25)" />
          </Pie>
        </PieChart>
      </ResponsiveContainer>

      <div className="pointer-events-none absolute inset-x-0 bottom-1 flex flex-col items-center">
        <span className={`font-mono-nums text-2xl font-bold leading-none ${textClass}`}>
          {displayScore}
          <span className="text-xs font-medium text-[#6B7280] dark:text-slate-400">
            /100
          </span>
        </span>
        <span className="mt-0.5 text-[11px] font-semibold text-[#4B5563] dark:text-slate-300">
          {tierLabel}
        </span>
      </div>
    </div>
  );
}

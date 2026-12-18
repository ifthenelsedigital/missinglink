// src/components/BrandMark.tsx
import React from 'react';

const M_POINTS = [
  { x: 10, y: 30 },
  { x: 10, y: 10 },
  { x: 20, y: 22 },
  { x: 30, y: 10 },
  { x: 30, y: 30 },
];

export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-label="Missing Link logo"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="mlNavTeal" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#054B48" />
          <stop offset="55%" stopColor="#0B7A75" />
          <stop offset="100%" stopColor="#129A91" />
        </linearGradient>
        <linearGradient id="mlNavGold" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C9A227" />
          <stop offset="50%" stopColor="#F3DF99" />
          <stop offset="100%" stopColor="#B88E1E" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="#F4FAF9" stroke="#D7E6E4" strokeWidth="1" />
      <path
        d="M10 30 L10 10 L20 22 L30 10 L30 30"
        stroke="url(#mlNavTeal)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {M_POINTS.map((p, idx) => (
        <g key={idx}>
          <circle cx={p.x} cy={p.y} r="2.7" fill="#FFFFFF" stroke="#0B7A75" strokeWidth="1.5" />
          <circle cx={p.x} cy={p.y} r="3.6" stroke="url(#mlNavGold)" strokeWidth="0.65" />
        </g>
      ))}
    </svg>
  );
}

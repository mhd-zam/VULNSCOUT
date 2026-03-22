'use client'

import { DashboardStats } from '@/types'

interface StatsCardsProps {
  stats: DashboardStats
}

export default function StatsCards({ stats }: StatsCardsProps) {
  const resolutionRate = stats.fixed_issues + stats.open_vulnerabilities > 0
    ? Math.round((stats.fixed_issues / (stats.fixed_issues + stats.open_vulnerabilities)) * 100)
    : 0

  const cards = [
    {
      label: 'TOTAL SCANS',
      value: stats.total_scans.toLocaleString(),
      valueSuffix: null,
      subText: '+12% FROM LAST MO',
      subTextColor: 'text-[#00FF41]',
      subIcon: 'trending_up',
      valueColor: 'text-white',
    },
    {
      label: 'OPEN VULNS',
      value: stats.open_vulnerabilities.toString(),
      valueSuffix: null,
      subText: 'REQUIRES ACTION',
      subTextColor: 'text-error',
      subIcon: 'warning',
      valueColor: 'text-error',
    },
    {
      label: 'FIXED',
      value: stats.fixed_issues.toString(),
      valueSuffix: null,
      subText: `${resolutionRate}% RESOLUTION RATE`,
      subTextColor: 'text-zinc-500',
      subIcon: 'check_circle',
      valueColor: 'text-[#00FF41]',
    },
    {
      label: 'AVG RISK',
      value: stats.avg_risk_score.toFixed(0),
      valueSuffix: '/100',
      subText: 'ELEVATED THREAT LEVEL',
      subTextColor: 'text-zinc-500',
      subIcon: 'analytics',
      valueColor: 'text-white',
      valueSuffixColor: 'text-zinc-600',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {cards.map((card) => (
        <div
          key={card.label}
          className="brutalist-border p-6 bg-[#131313]"
        >
          <div className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] mb-2 font-bold">
            {card.label}
          </div>

          <div className={`text-4xl font-bold tracking-tighter ${card.valueColor}`}>
            {card.value}
            {card.valueSuffix && (
              <span className={`text-lg ${card.valueSuffixColor || 'text-zinc-600'}`}>
                {card.valueSuffix}
              </span>
            )}
          </div>

          <div className={`mt-4 flex items-center text-[10px] ${card.subTextColor}`}>
            <span className="material-symbols-outlined text-sm mr-1">
              {card.subIcon}
            </span>
            <span className="uppercase">{card.subText}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

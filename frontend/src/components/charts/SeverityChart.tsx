'use client'

import { DashboardStats } from '@/types'

interface SeverityChartProps {
  stats: DashboardStats
}

const BARS = [
  { key: 'critical_count' as const, label: 'CRIT', bgFill: 'bg-error', bgContainer: 'bg-error-container/20' },
  { key: 'high_count' as const, label: 'HIGH', bgFill: 'bg-[#93000a]', bgContainer: 'bg-zinc-900' },
  { key: 'medium_count' as const, label: 'MED', bgFill: 'bg-[#f9f9f9]/20', bgContainer: 'bg-zinc-900' },
  { key: 'low_count' as const, label: 'LOW', bgFill: 'bg-[#00FF41]', bgContainer: 'bg-zinc-900' },
]

export default function SeverityChart({ stats }: SeverityChartProps) {
  const values = BARS.map((b) => stats[b.key] as number)
  const maxVal = Math.max(...values, 1)
  const total = values.reduce((a, b) => a + b, 0)

  if (total === 0) {
    return (
      <div className="brutalist-border p-8 bg-[#131313] flex flex-col h-[360px]">
        <div className="flex justify-between items-center mb-10">
          <h2 className="text-sm font-bold uppercase tracking-widest text-white">SEVERITY BREAKDOWN</h2>
          <span className="material-symbols-outlined text-zinc-600">bar_chart</span>
        </div>
        <div className="flex-grow flex items-center justify-center text-sm font-mono text-zinc-600">
          No open vulnerabilities
        </div>
      </div>
    )
  }

  return (
    <div className="brutalist-border p-8 bg-[#131313] flex flex-col h-[360px]">
      <div className="flex justify-between items-center mb-10">
        <h2 className="text-sm font-bold uppercase tracking-widest text-white">SEVERITY BREAKDOWN</h2>
        <span className="material-symbols-outlined text-zinc-600">bar_chart</span>
      </div>
      
      <div className="flex-grow flex items-end justify-between gap-4 px-4">
        {BARS.map((bar, i) => {
          const val = values[i]
          const height = maxVal > 0 ? (val / maxVal) * 100 : 0
          return (
            <div key={bar.key} className="w-full flex flex-col items-center group h-full justify-end">
              <span className="text-xs font-bold font-mono text-zinc-400 mb-2">{val}</span>
              <div className={`w-full ${bar.bgContainer} brutalist-border relative overflow-hidden`} style={{ height: '80%' }}>
                <div 
                  className={`absolute bottom-0 left-0 w-full ${bar.bgFill} transition-all duration-500`} 
                  style={{ height: `${height}%` }}
                ></div>
              </div>
              <span className="text-[10px] text-zinc-500 mt-4 uppercase font-bold tracking-tighter">{bar.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

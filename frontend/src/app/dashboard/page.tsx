'use client'

import { useEffect, useState } from 'react'
import { dashboardApi, scanApi } from '@/lib/api'
import { DashboardStats, Scan } from '@/types'
import StatsCards from '@/components/dashboard/StatsCards'
import RecentScans from '@/components/dashboard/RecentScans'
import SeverityChart from '@/components/charts/SeverityChart'
import Header from '@/components/layout/Header'
import Link from 'next/link'
import { toast } from 'sonner'
import { formatDate } from '@/lib/utils'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [scans, setScans] = useState<Scan[]>([])
  const [trends, setTrends] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (showToast = false) => {
    try {
      const [statsData, scansData, trendsData] = await Promise.all([
        dashboardApi.getStats(),
        scanApi.listScans(5),
        dashboardApi.getTrends(14),
      ])
      setStats(statsData)
      setScans(scansData)
      setTrends(trendsData.trends || [])
      if (showToast) toast.success('Dashboard refreshed')
    } catch (error: any) {
      if (error.response?.status === 401) {
        return
      }
      setStats({
        total_scans: 0,
        open_vulnerabilities: 0,
        fixed_issues: 0,
        avg_risk_score: 0,
        scans_today: 0,
        critical_count: 0,
        high_count: 0,
        medium_count: 0,
        low_count: 0,
      })
      setScans([])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(() => {
      const hasRunning = scans.some(s => s.status === 'queued' || s.status === 'running')
      if (hasRunning) fetchData()
    }, 10000)
    return () => clearInterval(interval)
  }, [])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchData(true)
  }

  // Generate SVG trend line chart
  const renderTrendChart = () => {
    if (trends.length === 0) return null

    const width = 600
    const height = 200
    const padding = { top: 20, right: 20, bottom: 30, left: 40 }
    const chartW = width - padding.left - padding.right
    const chartH = height - padding.top - padding.bottom

    const maxRisk = Math.max(...trends.map(t => t.risk_score), 100)
    const minRisk = 0

    const points = trends.map((t, i) => {
      const x = padding.left + (i / Math.max(trends.length - 1, 1)) * chartW
      const y = padding.top + chartH - ((t.risk_score - minRisk) / (maxRisk - minRisk)) * chartH
      return { x, y, date: t.date, value: t.risk_score }
    })

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')

    // Grid lines (4 horizontal)
    const gridLines = [0, 25, 50, 75, 100].map(val => {
      const y = padding.top + chartH - ((val - minRisk) / (maxRisk - minRisk)) * chartH
      return { y, val }
    })

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full"
        style={{ overflow: 'visible' }}
      >
        {/* Grid lines */}
        {gridLines.map(({ y, val }) => (
          <g key={val}>
            <line
              x1={padding.left}
              y1={y}
              x2={width - padding.right}
              y2={y}
              stroke="#353534"
              strokeWidth="0.5"
            />
            <text
              x={padding.left - 8}
              y={y + 3}
              textAnchor="end"
              fill="#71717a"
              fontSize="9"
              fontFamily="'JetBrains Mono', monospace"
            >
              {val}
            </text>
          </g>
        ))}

        {/* Line */}
        <path
          d={linePath}
          fill="none"
          stroke="#00FF41"
          strokeWidth="2"
        />

        {/* Area fill */}
        <path
          d={`${linePath} L ${points[points.length - 1]?.x} ${padding.top + chartH} L ${points[0]?.x} ${padding.top + chartH} Z`}
          fill="url(#trendGradient)"
        />

        {/* Gradient definition */}
        <defs>
          <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00FF41" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#00FF41" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Dots */}
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r="2.5"
            fill="#00FF41"
          />
        ))}

        {/* Date labels */}
        {points.filter((_, i) => i % Math.max(Math.floor(points.length / 5), 1) === 0 || i === points.length - 1).map((p, i) => (
          <text
            key={i}
            x={p.x}
            y={height - 5}
            textAnchor="middle"
            fill="#71717a"
            fontSize="9"
            fontFamily="'JetBrains Mono', monospace"
          >
            {new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </text>
        ))}
      </svg>
    )
  }

  // Terminal feed lines
  const terminalLines = [
    { time: '14:32:01', msg: '[SYS] Scanning daemon active', color: '#00FF41' },
    { time: '14:31:58', msg: '[NET] TLS handshake verified', color: '#71717a' },
    { time: '14:31:45', msg: '[CVE] Database synced (v2024.03)', color: '#00FF41' },
    { time: '14:31:30', msg: '[AUTH] Session token refreshed', color: '#71717a' },
    { time: '14:31:12', msg: '[SCAN] Queue processor idle', color: '#71717a' },
    { time: '14:30:58', msg: '[MEM] Heap usage: 42.1MB / 512MB', color: '#71717a' },
  ]

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0a0a0a] min-h-screen pt-24">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 spinner" />
          <p className="text-sm uppercase tracking-widest font-mono text-zinc-500">
            Loading dashboard...
          </p>
        </div>
      </div>
    )
  }

  return (
    <>
      <Header title="DASHBOARD" />

      <main className="pt-24 min-h-screen p-8 bg-[#0a0a0a]">
        {/* Stats Cards */}
        {stats && <StatsCards stats={stats} />}

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Severity Breakdown */}
          {stats && <SeverityChart stats={stats} />}

          {/* 14-Day Threat Trend */}
          <div className="brutalist-border p-8 bg-[#131313] flex flex-col h-[360px] relative overflow-hidden">
            <div className="flex justify-between items-center mb-10">
              <h2 className="text-sm font-bold uppercase tracking-widest text-white">14-DAY THREAT TREND</h2>
              <span className="material-symbols-outlined text-zinc-600">show_chart</span>
            </div>
            
            <div className="flex-grow relative border-l border-b border-[#353534] mt-4">
              <div className="h-full">
                {trends.length > 0 ? (
                  renderTrendChart()
                ) : (
                  <div className="flex items-center justify-center h-full text-sm font-mono text-zinc-500">
                    No trend data available
                  </div>
                )}
              </div>
            </div>
            {trends.length > 0 && (
              <div className="flex justify-between mt-4 text-[10px] text-zinc-600 font-bold uppercase">
                <span>{new Date(trends[0].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                <span>{new Date(trends[Math.floor(trends.length / 2)].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                <span>{new Date(trends[trends.length - 1].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
              </div>
            )}
          </div>
        </div>

        {/* Recent Scans Table */}
        <RecentScans scans={scans} />

        {/* Decorative terminal output */}
        <div className="fixed bottom-4 right-4 z-50 brutalist-border bg-black/80 backdrop-blur-md p-4 w-72 text-[9px] font-mono text-zinc-500 overflow-hidden hidden xl:block">
          <div className="flex justify-between items-center mb-2 text-[#00FF41] font-bold border-b border-[#353534] pb-1">
            <span>SYSTEM_FEED.LOG</span>
            <span className="animate-pulse">●</span>
          </div>
          <div className="space-y-1">
            {terminalLines.map((line, i) => (
              <p key={i}>
                <span className="text-zinc-600 mr-2">{line.time}</span>
                <span style={{ color: line.color }}>{line.msg}</span>
              </p>
            ))}
            <p>&gt; █</p>
          </div>
        </div>
      </main>
    </>
  )
}

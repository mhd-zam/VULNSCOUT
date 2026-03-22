'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Sidebar from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'
import VulnerabilityCard from '@/components/scans/VulnerabilityCard'
import { ScanDetail } from '@/types'
import { scanApi } from '@/lib/api'
import { formatDate, getRiskScoreColor, getRiskLabel } from '@/lib/utils'
import {
  Loader2, ArrowLeft, Download, RefreshCw,
  AlertTriangle, CheckCircle
} from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { downloadBlob } from '@/lib/utils'

const statusConfig: Record<string, { bgClass: string; textClass: string; borderClass: string }> = {
  queued: { bgClass: 'bg-surface-container-highest', textClass: 'text-zinc-400', borderClass: 'border-zinc-700' },
  running: { bgClass: 'bg-surface-container-highest', textClass: 'text-zinc-400', borderClass: 'border-zinc-700' },
  completed: { bgClass: 'bg-[#00FF41]/10', textClass: 'text-[#00FF41]', borderClass: 'border-[#00FF41]/30' },
  failed: { bgClass: 'bg-error-container/20', textClass: 'text-error', borderClass: 'border-error/30' },
}

const severityConfig: Record<string, { bg: string, text: string, border: string }> = {
  critical: { bg: 'bg-error-container/20', text: 'text-error', border: 'border-error/30' },
  high:     { bg: 'bg-[#93000a]/20', text: 'text-[#93000a]', border: 'border-[#93000a]/30' },
  medium:   { bg: 'bg-[#f9f9f9]/10', text: 'text-[#f9f9f9]', border: 'border-[#f9f9f9]/20' },
  low:      { bg: 'bg-[#00FF41]/10', text: 'text-[#00FF41]', border: 'border-[#00FF41]/30' },
  info:     { bg: 'bg-zinc-800', text: 'text-zinc-400', border: 'border-zinc-700' },
}

type FilterSeverity = 'all' | 'critical' | 'high' | 'medium' | 'low' | 'info'
type FilterStatus = 'all' | 'open' | 'fixed'

export default function ScanDetailPage() {
  const params = useParams()
  const router = useRouter()
  const scanId = params.id as string

  const [detail, setDetail] = useState<ScanDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [filterSeverity, setFilterSeverity] = useState<FilterSeverity>('all')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('open')
  const [filterModule, setFilterModule] = useState('all')
  const [downloadingReport, setDownloadingReport] = useState(false)
  const [activeTab, setActiveTab] = useState<'vulnerabilities' | 'logs'>('vulnerabilities')

  const fetchScan = useCallback(async () => {
    try {
      const data = await scanApi.getScan(scanId)
      setDetail(data)
    } catch (error: any) {
      if (error.response?.status === 404) {
        toast.error('Scan not found')
        router.push('/history')
      }
    } finally {
      setLoading(false)
    }
  }, [scanId, router])

  useEffect(() => {
    fetchScan()
  }, [fetchScan])

  useEffect(() => {
    if (!detail) return
    if (detail.scan.status === 'queued' || detail.scan.status === 'running') {
      const interval = setInterval(fetchScan, 3000)
      return () => clearInterval(interval)
    }
  }, [detail?.scan.status, fetchScan])

  const handleDownloadReport = async () => {
    setDownloadingReport(true)
    try {
      const blob = await scanApi.getReport(scanId)
      downloadBlob(blob, `vulnscout-report-${scanId.slice(0, 8)}.pdf`)
      toast.success('Report downloaded!')
    } catch (error) {
      toast.error('Failed to generate report')
    } finally {
      setDownloadingReport(false)
    }
  }

  const handleVulnStatusChange = (id: string, status: string) => {
    if (!detail) return
    setDetail({
      ...detail,
      vulnerabilities: detail.vulnerabilities.map(v =>
        v.id === id ? { ...v, status: status as any } : v
      )
    })
  }

  if (loading) {
    return (
      <div className="flex min-h-screen bg-[#0a0a0a]" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
        <Sidebar />
        <div className="flex-1 ml-64 flex items-center justify-center pt-24">
          <Loader2 className="w-8 h-8 animate-spin text-[#00FF41]" />
        </div>
      </div>
    )
  }

  if (!detail) return null

  const { scan, vulnerabilities, logs } = detail

  const severityCounts = vulnerabilities.reduce((acc, v) => {
    acc[v.severity] = (acc[v.severity] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const modules = Array.from(new Set(vulnerabilities.map(v => v.module)))

  const filtered = vulnerabilities.filter(v => {
    if (filterSeverity !== 'all' && v.severity !== filterSeverity) return false
    if (filterStatus !== 'all' && v.status !== filterStatus) return false
    if (filterModule !== 'all' && v.module !== filterModule) return false
    return true
  })

  // Brutalist icon selection based on target array
  const targetIcon = scan.target_type === 'github' ? 'code' : scan.target_type === 'domain' ? 'language' : 'data_object'
  const currentStatusConfig = statusConfig[scan.status] || statusConfig.queued

  return (
    <div className="flex min-h-screen bg-[#0a0a0a] text-[#e5e2e1] font-sans selection:bg-[#00ff41] selection:text-black" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        <Header title="SCAN RESULTS" subtitle={scan.target_url.toUpperCase()} />

        <main className="flex-1 p-8 pt-24 bg-[#0a0a0a] space-y-6">
          {/* -- Back + Actions -- */}
          <div className="flex items-center justify-between">
            <Link
              href="/history"
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-500 hover:text-white transition-none"
            >
              <ArrowLeft className="w-4 h-4" />
              BACK TO HISTORY
            </Link>
            <div className="flex items-center gap-4">
              <button
                onClick={fetchScan}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-widest border border-[#353534] text-zinc-400 hover:text-white hover:border-zinc-500 transition-none"
              >
                <RefreshCw className="w-3 h-3" />
                REFRESH
              </button>

              {scan.status === 'completed' && (
                <button
                  onClick={handleDownloadReport}
                  disabled={downloadingReport}
                  className="flex items-center gap-2 px-6 py-2 bg-[#00FF41] text-black text-xs font-bold uppercase tracking-widest hover:bg-[#00e639] transition-none disabled:opacity-50"
                >
                  {downloadingReport ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  DOWNLOAD PDF
                </button>
              )}
            </div>
          </div>

          {/* -- Scan Overview Card -- */}
          <div className="p-8 brutalist-border bg-[#131313] relative overflow-hidden">
            {scan.status === 'completed' && scan.risk_score > 60 && (
              <div className="absolute inset-0 pointer-events-none bg-error/5" />
            )}

            <div className="flex items-start justify-between relative">
              <div className="flex items-start gap-6">
                <div className="w-16 h-16 flex items-center justify-center flex-shrink-0 brutalist-border bg-[#0e0e0e]">
                  <span className="material-symbols-outlined text-[32px] text-[#00FF41]">{targetIcon}</span>
                </div>

                <div>
                  <div className="flex items-center gap-4 mb-3 flex-wrap">
                    <h2 className="font-bold text-2xl uppercase tracking-widest text-white">
                      {scan.target_url.replace(/^https?:\/\//, '')}
                    </h2>
                    <span className="text-[10px] px-2 py-0.5 uppercase font-bold tracking-widest bg-[#00FF41]/10 text-[#00FF41] border border-[#00FF41]/30">
                      {scan.scan_type}
                    </span>
                  </div>

                  <div className="flex items-center gap-6 text-xs font-mono text-zinc-500 uppercase tracking-tighter flex-wrap">
                    <span className={`${currentStatusConfig.bgClass} ${currentStatusConfig.textClass} px-2 py-0.5 border ${currentStatusConfig.borderClass} font-bold`}>
                      {scan.status}
                    </span>
                    <span>{formatDate(scan.created_at)}</span>
                    {scan.completed_at && (
                      <span>COMPLETED {formatDate(scan.completed_at)}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Risk Score */}
              {scan.status === 'completed' && (
                <div className="text-right flex-shrink-0">
                  <div className={`text-6xl font-bold tracking-tighter ${scan.risk_score >= 80 ? 'text-error' : (scan.risk_score >= 40 ? 'text-[#f9f9f9]' : 'text-[#00FF41]')}`}>
                    {scan.risk_score.toFixed(0)}
                  </div>
                  <div className="text-[10px] mt-2 text-zinc-500 uppercase tracking-widest font-bold">
                    / 100 RISK SCORE
                  </div>
                  <div className={`text-xs mt-1 font-bold uppercase tracking-widest ${scan.risk_score >= 80 ? 'text-error' : (scan.risk_score >= 40 ? 'text-[#f9f9f9]' : 'text-[#00FF41]')}`}>
                    {getRiskLabel(scan.risk_score)}
                  </div>
                </div>
              )}
            </div>

            {/* Running indicator */}
            {(scan.status === 'queued' || scan.status === 'running') && (
              <div className="mt-8 p-6 border border-[#353534] bg-[#0e0e0e]">
                <div className="flex items-center gap-3 text-sm mb-3 uppercase font-bold tracking-widest text-[#00FF41]">
                  <span className="w-3 h-3 rounded-full animate-pulse flex-shrink-0 bg-[#00FF41]" />
                  {scan.status === 'queued' ? 'SCAN QUEUED, STARTING SOON...' : 'SCAN IN PROGRESS...'}
                </div>
                {logs.length > 0 && (
                  <p className="text-xs font-mono text-zinc-500 uppercase tracking-tighter">
                    {logs[logs.length - 1].message}
                  </p>
                )}
              </div>
            )}

            {/* Severity summary pills */}
            {scan.status === 'completed' && (
              <div className="flex gap-3 mt-8 flex-wrap">
                {['critical', 'high', 'medium', 'low', 'info'].map(sev => {
                  const count = severityCounts[sev] || 0
                  if (count === 0) return null
                  const isActive = filterSeverity === sev
                  const config = severityConfig[sev]
                  
                  return (
                    <button
                      key={sev}
                      onClick={() => setFilterSeverity(sev as FilterSeverity)}
                      className={`flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-widest border transition-none ${isActive ? `${config.bg} ${config.text} ${config.border}` : `bg-transparent border-[#353534] text-zinc-500 hover:border-zinc-500`}`}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {count} {sev}
                    </button>
                  )
                })}
                {filterSeverity !== 'all' && (
                  <button
                    onClick={() => setFilterSeverity('all')}
                    className="px-4 py-2 text-xs uppercase font-bold tracking-widest text-zinc-400 hover:text-white transition-none"
                  >
                    SHOW ALL
                  </button>
                )}
              </div>
            )}
          </div>

          {/* -- Tabs -- */}
          {scan.status === 'completed' && (
            <div>
              <div className="flex gap-0 mb-6 border-b border-[#353534]">
                {(['vulnerabilities', 'logs'] as const).map((tab) => {
                  const isActive = activeTab === tab
                  const label =
                    tab === 'vulnerabilities'
                      ? `VULNERABILITIES (${vulnerabilities.length})`
                      : `SCAN LOGS (${logs.length})`
                  return (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`px-8 py-4 text-xs font-bold uppercase tracking-widest transition-none border-b-2 -mb-[1px] ${isActive ? 'text-[#00FF41] border-[#00FF41]' : 'text-zinc-500 border-transparent hover:text-white'}`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>

              {activeTab === 'vulnerabilities' && (
                <div>
                  {/* Filter bar */}
                  <div className="flex items-center gap-4 mb-6 flex-wrap">
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
                      className="bg-[#131313] border-none text-white py-3 px-4 text-xs font-mono tracking-tighter outline-none focus:ring-0 uppercase cursor-pointer brutalist-border"
                    >
                      <option value="all">ALL STATUS</option>
                      <option value="open">OPEN</option>
                      <option value="fixed">FIXED</option>
                    </select>
                    <select
                      value={filterModule}
                      onChange={(e) => setFilterModule(e.target.value)}
                      className="bg-[#131313] border-none text-white py-3 px-4 text-xs font-mono tracking-tighter outline-none focus:ring-0 uppercase cursor-pointer brutalist-border"
                    >
                      <option value="all">ALL MODULES</option>
                      {modules.map(m => (
                        <option key={m} value={m}>
                          {m.replace('_scanner', '').replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                    <span className="text-[10px] ml-auto uppercase tracking-[0.2em] font-bold text-zinc-500">
                      {filtered.length} OF {vulnerabilities.length} SHOWN
                    </span>
                  </div>

                  {filtered.length === 0 ? (
                    <div className="text-center py-20 bg-[#131313] brutalist-border border-dashed border-zinc-700">
                      <span className="material-symbols-outlined text-[48px] text-[#00FF41] mb-4 block">verified</span>
                      <p className="font-bold mb-2 uppercase tracking-widest text-[#e5e2e1]">
                        NO VULNERABILITIES MATCH FILTERS
                      </p>
                      <p className="text-xs font-mono tracking-tighter text-zinc-500 uppercase">
                        TRY ADJUSTING THE FILTERS ABOVE
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filtered.map(vuln => (
                        <VulnerabilityCard
                          key={vuln.id}
                          vulnerability={vuln}
                          scanId={scanId}
                          onStatusChange={handleVulnStatusChange}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'logs' && (
                <div className="brutalist-border bg-[#0e0e0e]">
                  <div className="p-6 space-y-2 max-h-[600px] overflow-y-auto font-mono text-xs">
                    {logs.map((log, i) => (
                      <div key={i} className="flex items-start gap-4">
                        <span className="flex-shrink-0 text-zinc-600">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                        <span
                          className={`uppercase flex-shrink-0 font-bold tracking-widest ${log.level === 'error' ? 'text-error' : log.level === 'warning' ? 'text-warning' : 'text-zinc-500'}`}
                        >
                          [{log.level}]
                        </span>
                        <span className={`${log.level === 'error' ? 'text-error' : log.level === 'warning' ? 'text-warning' : 'text-zinc-400'}`}>
                          {log.message}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'
import { scanApi } from '@/lib/api'
import { Scan } from '@/types'
import { formatRelativeTime, getRiskScoreColor } from '@/lib/utils'
import { Github, Globe, Code2, Trash2, Eye, Loader2, Search, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

const targetIcons: Record<string, string> = {
  github: 'code',
  domain: 'language',
  code: 'data_object',
}

const statusConfig: Record<string, { label: string; bgClass: string; textClass: string; borderClass: string }> = {
  queued: { label: 'QUEUED', bgClass: 'bg-surface-container-highest', textClass: 'text-zinc-400', borderClass: 'border-zinc-700' },
  running: { label: 'IN PROGRESS', bgClass: 'bg-surface-container-highest', textClass: 'text-zinc-400', borderClass: 'border-zinc-700' },
  completed: { label: 'COMPLETED', bgClass: 'bg-[#00FF41]/10', textClass: 'text-[#00FF41]', borderClass: 'border-[#00FF41]/30' },
  failed: { label: 'FAILED', bgClass: 'bg-error-container/20', textClass: 'text-error', borderClass: 'border-error/30' },
}

export default function HistoryPage() {
  const router = useRouter()
  const [scans, setScans] = useState<Scan[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    fetchScans()
  }, [])

  const fetchScans = async () => {
    try {
      const data = await scanApi.listScans(100)
      setScans(data)
    } catch (error) {
      toast.error('Failed to load scan history')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (e: React.MouseEvent, scanId: string) => {
    e.stopPropagation()
    if (!confirm('Are you sure you want to delete this scan and all its results?')) return

    setDeletingId(scanId)
    try {
      await scanApi.deleteScan(scanId)
      setScans(scans.filter(s => s.id !== scanId))
      toast.success('Scan deleted')
    } catch (error) {
      toast.error('Failed to delete scan')
    } finally {
      setDeletingId(null)
    }
  }

  const filtered = scans.filter(scan => {
    if (filterStatus !== 'all' && scan.status !== filterStatus) return false
    if (searchQuery && !scan.target_url.toLowerCase().includes(searchQuery.toLowerCase())) return false
    return true
  })

  return (
    <div className="flex min-h-screen bg-[#0a0a0a] text-[#e5e2e1] font-sans selection:bg-[#00ff41] selection:text-black" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        <Header title="SCAN HISTORY" subtitle="ALL PREVIOUS SECURITY SCANS" />

        <main className="flex-1 p-8 pt-24 bg-[#0a0a0a]">
          {/* Filters */}
          <div className="flex items-center gap-4 mb-8 flex-wrap">
            <div className="relative flex-1 max-w-sm brutalist-border bg-[#131313] flex items-center">
              <span className="material-symbols-outlined text-zinc-500 absolute left-3">search</span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="SEARCH BY URL..."
                className="w-full bg-transparent border-none text-white focus:ring-0 pl-10 py-3 text-sm font-mono tracking-tighter placeholder:text-zinc-600 outline-none"
              />
            </div>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="brutalist-border bg-[#131313] text-white border-none py-3 px-4 text-sm font-mono tracking-tighter outline-none focus:ring-0 uppercase cursor-pointer"
            >
              <option value="all">ALL STATUS</option>
              <option value="queued">QUEUED</option>
              <option value="running">RUNNING</option>
              <option value="completed">COMPLETED</option>
              <option value="failed">FAILED</option>
            </select>

            <span className="text-[10px] ml-auto uppercase tracking-[0.2em] text-zinc-500 font-bold">
              {filtered.length} SCAN{filtered.length !== 1 ? 'S' : ''} FOUND
            </span>
          </div>

          {/* Content */}
          {loading ? (
            <div className="flex items-center justify-center py-20 bg-[#131313] brutalist-border">
              <div className="w-8 h-8 spinner" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-24 brutalist-border bg-[#131313]">
              {scans.length === 0 ? (
                <>
                  <div className="w-14 h-14 flex items-center justify-center mx-auto mb-4 brutalist-border bg-[#0a0a0a]">
                    <span className="material-symbols-outlined text-[28px] text-zinc-500">inventory_2</span>
                  </div>
                  <p className="font-bold mb-1.5 uppercase tracking-widest text-white">NO SCANS YET</p>
                  <p className="text-sm mb-6 font-mono text-zinc-500">Your scan history will appear here</p>
                  <Link
                    href="/scans/new"
                    className="inline-flex text-sm px-6 py-2.5 font-bold uppercase tracking-tighter bg-[#00FF41] text-black hover:bg-[#00e639] transition-none"
                  >
                    START FIRST SCAN
                  </Link>
                </>
              ) : (
                <>
                  <div className="w-14 h-14 flex items-center justify-center mx-auto mb-4 brutalist-border bg-[#0a0a0a]">
                    <span className="material-symbols-outlined text-[28px] text-zinc-500">search_off</span>
                  </div>
                  <p className="font-bold mb-1.5 uppercase tracking-widest text-white">NO SCANS MATCH FILTERS</p>
                  <p className="text-sm font-mono text-zinc-500">Try adjusting your search query or status filter</p>
                </>
              )}
            </div>
          ) : (
            <div className="overflow-hidden brutalist-border bg-[#131313]">
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono">
                  <thead>
                    <tr className="text-[10px] text-zinc-500 border-b border-[#353534] uppercase tracking-wider bg-[#0e0e0e]">
                      <th className="px-8 py-4 font-bold">TARGET</th>
                      <th className="px-8 py-4 font-bold">TYPE</th>
                      <th className="px-8 py-4 font-bold">STATUS</th>
                      <th className="px-8 py-4 font-bold">RISK</th>
                      <th className="px-8 py-4 font-bold">ISSUES</th>
                      <th className="px-8 py-4 font-bold">DATE</th>
                      <th className="px-8 py-4 font-bold">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-[#353534]">
                    {filtered.map((scan) => {
                      const icon = targetIcons[scan.target_type] || 'data_object'
                      const status = statusConfig[scan.status] || statusConfig.queued
                      
                      return (
                        <tr
                          key={scan.id}
                          className="hover:bg-[#1c1b1b] transition-none group cursor-pointer"
                          onClick={() => router.push(`/scans/${scan.id}`)}
                        >
                          <td className="px-8 py-5 text-white font-medium uppercase tracking-tighter">
                            <div className="flex items-center gap-2">
                              <span className="material-symbols-outlined text-[16px] text-zinc-500 group-hover:text-white transition-none">{icon}</span>
                              <span className="truncate max-w-[200px]">
                                {scan.target_url.replace(/^https?:\/\//, '').replace(/^github\.com\//, '')}
                              </span>
                            </div>
                          </td>

                          <td className="px-8 py-5 text-zinc-400">
                            {scan.scan_type}
                          </td>

                          <td className="px-8 py-5">
                            <span className={`${status.bgClass} ${status.textClass} px-2 py-0.5 text-[10px] border ${status.borderClass} uppercase font-bold`}>
                              {status.label}
                            </span>
                          </td>

                          <td className={`px-8 py-5 font-bold ${scan.status === 'completed' && scan.risk_score >= 80 ? 'text-error' : (scan.status === 'completed' ? 'text-white' : 'text-zinc-600')}`}>
                            {scan.status === 'completed' ? scan.risk_score.toFixed(0) : '--'}
                          </td>

                          <td className="px-8 py-5 font-mono text-zinc-400">
                            {scan.vulnerability_count ?? '--'}
                          </td>

                          <td className="px-8 py-5 text-zinc-500 uppercase text-[12px]">
                            {formatRelativeTime(scan.created_at)}
                          </td>

                          <td className="px-8 py-5">
                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-none">
                              <button
                                onClick={(e) => handleDelete(e, scan.id)}
                                disabled={deletingId === scan.id}
                                className="p-1.5 text-zinc-500 hover:text-error hover:bg-error-container/20 transition-none brutalist-border"
                              >
                                {deletingId === scan.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <span className="material-symbols-outlined text-[16px]">delete</span>
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

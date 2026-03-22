'use client'

import Link from 'next/link'
import { Scan } from '@/types'
import { formatRelativeTime, getRiskScoreColor } from '@/lib/utils'
import { useRouter } from 'next/navigation'

interface RecentScansProps {
  scans: Scan[]
  loading?: boolean
}

const targetTypeIcon: Record<string, string> = {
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

export default function RecentScans({ scans, loading }: RecentScansProps) {
  const router = useRouter()
  
  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center brutalist-border bg-[#131313]">
        <div className="w-7 h-7 spinner" />
      </div>
    )
  }

  if (scans.length === 0) {
    return (
      <div className="p-12 text-center brutalist-border bg-[#131313]">
        <div className="w-14 h-14 flex items-center justify-center mx-auto mb-4 brutalist-border bg-[#0a0a0a]">
          <span className="material-symbols-outlined text-[28px] text-zinc-500">radar</span>
        </div>
        <p className="font-bold mb-1.5 uppercase tracking-tighter text-sm font-sans text-white">
          No scans yet
        </p>
        <p className="text-sm mb-6 font-mono text-zinc-500">
          Start your first security scan to see results here
        </p>
        <Link
          href="/scans/new"
          className="inline-flex text-sm px-6 py-2 font-bold uppercase tracking-tighter bg-[#00FF41] text-black hover:bg-[#00e639] transition-none"
        >
          Start First Scan
        </Link>
      </div>
    )
  }

  return (
    <div className="brutalist-border bg-[#131313] overflow-hidden">
      <div className="px-8 py-6 border-b border-[#353534] flex justify-between items-center">
        <h2 className="text-sm font-bold uppercase tracking-widest text-white">RECENT SCANS</h2>
        <div className="flex items-center gap-4 text-[10px] text-[#00FF41] font-bold">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-[#00FF41]"></span>
            SYSTEMS ONLINE
          </span>
          <span className="text-zinc-600">|</span>
          <Link href="/history" className="hover:underline">VIEW ALL LOGS</Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left font-mono">
          <thead>
            <tr className="text-[10px] text-zinc-500 border-b border-[#353534] uppercase tracking-wider bg-[#0e0e0e]">
              <th className="px-8 py-4 font-bold">TARGET</th>
              <th className="px-8 py-4 font-bold">TYPE</th>
              <th className="px-8 py-4 font-bold">STATUS</th>
              <th className="px-8 py-4 font-bold">RISK</th>
              <th className="px-8 py-4 font-bold">DATE</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-[#353534]">
            {scans.map((scan) => {
              const icon = targetTypeIcon[scan.target_type] || 'data_object'
              const status = statusConfig[scan.status] || statusConfig.queued
              const target = scan.target_url
                .replace(/^https?:\/\//, '')
                .replace(/^github\.com\//, '')

              return (
                <tr
                  key={scan.id}
                  className="hover:bg-[#1c1b1b] transition-none group cursor-pointer"
                  onClick={() => router.push(`/scans/${scan.id}`)}
                >
                  <td className="px-8 py-5 text-white font-medium uppercase tracking-tighter">
                    <div className="flex items-center gap-2">
                       <span className="material-symbols-outlined text-[16px] text-zinc-500 group-hover:text-white transition-none">{icon}</span>
                       <span className="truncate max-w-[200px]">{target}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-zinc-400">{scan.scan_type}</td>
                  <td className="px-8 py-5">
                    <span className={`${status.bgClass} ${status.textClass} px-2 py-0.5 text-[10px] border ${status.borderClass} uppercase font-bold`}>
                      {status.label}
                    </span>
                  </td>
                  <td className={`px-8 py-5 font-bold ${scan.status === 'completed' && scan.risk_score >= 80 ? 'text-error' : (scan.status === 'completed' ? 'text-white' : 'text-zinc-600')}`}>
                    {scan.status === 'completed' ? scan.risk_score.toFixed(0) : '--'}
                  </td>
                  <td className="px-8 py-5 text-zinc-500 uppercase text-[12px]">
                    {formatRelativeTime(scan.created_at)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

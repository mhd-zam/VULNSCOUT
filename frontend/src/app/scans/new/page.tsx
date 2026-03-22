'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/layout/Header'
import Sidebar from '@/components/layout/Sidebar'
import { scanApi } from '@/lib/api'
import { toast } from 'sonner'
import { Shield, AlertCircle } from 'lucide-react'

type TargetType = 'github' | 'domain' | 'code'
type ScanType = 'full' | 'quick' | 'code_only' | 'headers_only'

const targetTypes = [
  {
    id: 'github' as TargetType,
    label: 'GITHUB',
    icon: 'code',
    placeholder: 'https://github.com/username/repository',
    description: 'Scan a public or private GitHub repository for vulnerabilities',
  },
  {
    id: 'domain' as TargetType,
    label: 'DOMAIN',
    icon: 'language',
    placeholder: 'example.com or https://example.com',
    description: 'Scan a domain for security headers, SSL issues, and misconfigurations',
  },
  {
    id: 'code' as TargetType,
    label: 'CODE',
    icon: 'data_object',
    placeholder: 'Paste your code here for analysis...',
    description: 'Directly paste code snippets for quick vulnerability analysis',
    isTextarea: true,
  },
]

const scanTypes = [
  {
    id: 'full' as ScanType,
    label: 'FULL SCAN',
    description: 'SAST + Secrets + Dependencies + Headers + AI',
    badge: 'RECOMMENDED',
  },
  {
    id: 'quick' as ScanType,
    label: 'QUICK SCAN',
    description: 'SAST + Secrets only, faster results',
    badge: 'FAST',
  },
  {
    id: 'code_only' as ScanType,
    label: 'CODE ONLY',
    description: 'Static analysis and pattern detection',
    badge: null,
  },
  {
    id: 'headers_only' as ScanType,
    label: 'HEADERS ONLY',
    description: 'HTTP security headers and SSL check',
    badge: null,
  },
]

export default function NewScanPage() {
  const router = useRouter()
  const [targetType, setTargetType] = useState<TargetType>('github')
  const [scanType, setScanType] = useState<ScanType>('full')
  const [targetUrl, setTargetUrl] = useState('')
  const [codeContent, setCodeContent] = useState('')
  const [consent, setConsent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const selectedTarget = targetTypes.find(t => t.id === targetType)!

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!consent) {
      setError('Please confirm that you have authorization to scan this target.')
      return
    }

    const url = targetType === 'code' ? 'code://pasted-code' : targetUrl.trim()
    if (!url && targetType !== 'code') {
      setError('Please enter a target URL or repository.')
      return
    }

    if (targetType === 'code' && !codeContent.trim()) {
      setError('Please paste your code to analyze.')
      return
    }

    setLoading(true)
    try {
      const scan = await scanApi.startScan({
        target_url: url,
        target_type: targetType,
        scan_type: scanType,
        consent_given: consent,
        code_content: targetType === 'code' ? codeContent : undefined,
      })

      toast.success('Scan started successfully!')
      router.push(`/scans/${scan.id}`)
    } catch (err: any) {
      if (err.response?.status === 429) {
        setError('Daily scan limit reached. Upgrade to Pro for unlimited scans.')
      } else {
        setError(err.response?.data?.detail || 'Failed to start scan. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-[#0a0a0a] text-[#e5e2e1] font-sans selection:bg-[#00ff41] selection:text-black" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        <Header title="NEW SCAN" subtitle="CONFIGURE AND START A SECURITY SCAN" />

        <main className="flex-1 p-8 pt-24 bg-[#0a0a0a]">
          <div className="max-w-2xl brutalist-border p-8 bg-[#131313]">
            {/* Page heading */}
            <h1 className="text-sm font-bold uppercase tracking-widest mb-8 text-[#00FF41]">
              START NEW SCAN
            </h1>

            <form onSubmit={handleSubmit} className="space-y-8">

              {/* -- Target Type -- */}
              <div>
                <h2 className="text-xs font-bold mb-4 uppercase tracking-widest text-[#e5e2e1]">
                  TARGET TYPE
                </h2>
                <div className="flex gap-4">
                  {targetTypes.map((type) => {
                    const isActive = targetType === type.id
                    return (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => {
                          setTargetType(type.id)
                          setTargetUrl('')
                          setCodeContent('')
                        }}
                        className={`flex items-center gap-3 px-6 py-4 text-sm transition-none border ${isActive ? 'bg-[#00FF41]/10 border-[#00FF41] text-[#00FF41]' : 'bg-[#0a0a0a] border-[#353534] text-zinc-500 hover:text-white hover:border-zinc-500'}`}
                      >
                        <span className="material-symbols-outlined text-[18px]">{type.icon}</span>
                        <span className="font-bold uppercase tracking-widest">{type.label}</span>
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs mt-3 font-mono text-zinc-500 uppercase tracking-tighter">
                  {selectedTarget.description}
                </p>
              </div>

              {/* -- Target Input -- */}
              <div>
                <label className="block text-xs font-bold mb-4 uppercase tracking-widest text-[#e5e2e1]">
                  {targetType === 'code' ? 'CODE TO ANALYZE' : 'TARGET'}
                </label>
                {targetType === 'code' ? (
                  <textarea
                    value={codeContent}
                    onChange={(e) => setCodeContent(e.target.value)}
                    placeholder="Paste your Python, JavaScript, TypeScript, or other code here..."
                    rows={12}
                    className="w-full bg-[#0a0a0a] border border-[#353534] text-white p-4 text-sm font-mono focus:border-[#00FF41] focus:ring-1 focus:ring-[#00FF41] outline-none transition-none placeholder:text-zinc-700 resize-none"
                  />
                ) : (
                  <input
                    type="text"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder={selectedTarget.placeholder}
                    className="w-full bg-[#0a0a0a] border border-[#353534] text-white p-4 text-sm font-mono focus:border-[#00FF41] focus:ring-1 focus:ring-[#00FF41] outline-none transition-none placeholder:text-zinc-700"
                  />
                )}
              </div>

              {/* -- Scan Mode -- */}
              <div>
                <h2 className="text-xs font-bold mb-4 uppercase tracking-widest text-[#e5e2e1]">
                  SCAN MODE
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  {scanTypes
                    .filter(st => {
                      if (targetType === 'domain') return ['full', 'headers_only'].includes(st.id)
                      if (targetType === 'code') return ['full', 'quick', 'code_only'].includes(st.id)
                      return true
                    })
                    .map((type) => {
                      const isActive = scanType === type.id
                      return (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => setScanType(type.id)}
                          className={`flex items-start gap-4 p-5 text-left transition-none border ${isActive ? 'bg-[#00FF41]/10 border-[#00FF41]' : 'bg-[#0a0a0a] border-[#353534] hover:border-zinc-500'}`}
                        >
                          {/* Radio dot */}
                          <div className={`w-4 h-4 mt-0.5 flex-shrink-0 flex items-center justify-center border transition-none ${isActive ? 'border-[#00FF41]' : 'border-zinc-600'}`}>
                            {isActive && <div className="w-2 h-2 bg-[#00FF41]" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className={`text-sm font-bold uppercase tracking-widest ${isActive ? 'text-[#00FF41]' : 'text-white'}`}>
                                {type.label}
                              </span>
                              {type.badge && (
                                <span className={`text-[10px] px-2 py-0.5 uppercase font-bold tracking-widest ${isActive ? 'bg-[#00FF41] text-black' : 'bg-zinc-800 text-zinc-400'}`}>
                                  {type.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-mono text-zinc-500 uppercase tracking-tighter">
                              {type.description}
                            </p>
                          </div>
                        </button>
                      )
                    })}
                </div>
              </div>

              {/* -- Consent -- */}
              <div className="p-6 bg-[#0a0a0a] border border-[#353534]">
                <div className="flex items-start gap-4">
                  <button
                    type="button"
                    onClick={() => setConsent(!consent)}
                    className={`w-5 h-5 border flex-shrink-0 mt-0.5 flex items-center justify-center transition-none ${consent ? 'bg-[#00FF41] border-[#00FF41] text-black' : 'bg-transparent border-zinc-600'}`}
                  >
                    {consent && <span className="material-symbols-outlined text-[16px] font-bold">check</span>}
                  </button>
                  <div>
                    <p className="text-sm font-bold mb-2 uppercase tracking-widest text-[#e5e2e1]">
                      AUTHORIZATION CONFIRMATION <span className="text-error">*</span>
                    </p>
                    <p className="text-xs font-mono text-zinc-500 uppercase tracking-tighter">
                      I confirm that I have explicit authorization to scan this target. I am the owner of
                      this resource or have written permission from the owner. I agree to VulnScout&apos;s{' '}
                      <a href="/terms" className="text-[#00FF41]">Terms of Service</a>.
                      Unauthorized scanning is prohibited and may violate computer fraud laws.
                    </p>
                  </div>
                </div>
              </div>

              {/* -- Error -- */}
              {error && (
                <div className="flex items-center gap-3 p-4 bg-error-container/20 border border-error/30 text-error text-sm font-mono tracking-tighter uppercase font-bold">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              {/* -- Submit -- */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-[#00FF41] text-black font-bold uppercase tracking-widest text-sm flex items-center justify-center gap-3 hover:bg-[#00e639] transition-none disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 spinner border-t-black" />
                    STARTING SCAN...
                  </>
                ) : (
                  <>
                    <Shield className="w-5 h-5" />
                    START SCAN
                  </>
                )}
              </button>

              <p className="text-center text-[10px] font-mono text-zinc-600 uppercase tracking-[0.1em]">
                Scans typically complete in 30 seconds to 2 minutes depending on target size.
              </p>
            </form>
          </div>
        </main>
      </div>
    </div>
  )
}

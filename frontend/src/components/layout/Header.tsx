'use client'

import Link from 'next/link'

interface HeaderProps {
  title: string
  subtitle?: string
}

export default function Header({ title, subtitle }: HeaderProps) {
  return (
    <header className="fixed top-0 right-0 flex justify-between items-center px-8 py-6 z-40 bg-[#0a0a0a] border-b border-[#353534] w-[calc(100%-16rem)]">
      <h1 className="text-2xl font-bold text-white uppercase tracking-tighter" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
        {title}
        {subtitle && (
          <span className="block text-[10px] mt-0.5 uppercase tracking-[0.2em] font-mono text-zinc-500">
            {subtitle}
          </span>
        )}
      </h1>
      
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-4 text-zinc-400">
          <span 
            className="material-symbols-outlined cursor-pointer transition-colors"
            style={{ fontSize: '24px' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#00FF41'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'rgb(161 161 170)'
            }}
          >
            notifications
          </span>
          <span 
            className="material-symbols-outlined cursor-pointer transition-colors"
            style={{ fontSize: '24px' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#00FF41'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'rgb(161 161 170)'
            }}
          >
            terminal
          </span>
        </div>
        
        <Link
          href="/scans/new"
          className="text-black font-bold uppercase tracking-tighter px-6 py-2 transition-none"
          style={{
            background: '#00FF41',
            fontFamily: "'Space Grotesk', system-ui, sans-serif",
            borderRadius: '0',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#00e639'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#00FF41'
          }}
        >
          + NEW SCAN
        </Link>
      </div>
    </header>
  )
}

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createSupabaseClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

const navItems = [
  { href: '/dashboard', label: 'DASHBOARD', icon: 'dashboard' },
  { href: '/scans/new', label: 'NEW SCAN', icon: 'add_box' },
  { href: '/history', label: 'HISTORY', icon: 'history' },
  { href: '/profile', label: 'PROFILE', icon: 'account_circle' },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = async () => {
    try {
      const supabase = createSupabaseClient()
      await supabase.auth.signOut()
    } catch (e) {
      // ignore
    }
    router.push('/login')
    router.refresh()
  }

  return (
    <aside className="fixed left-0 top-0 h-screen flex flex-col justify-between py-8 bg-[#0a0a0a] border-r border-[#353534] w-64 z-50">
      <div className="flex flex-col gap-8">
        <div className="px-8">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="VulnScout Logo" className="w-8 h-8 object-contain" />
            <div className="text-xl font-bold tracking-tighter text-[#00FF41] font-mono">VULNSCOUT</div>
          </div>
          <div className="font-sans uppercase tracking-tighter text-[10px] text-zinc-500 mt-1" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
            V1.0.4-STABLE
          </div>
        </div>
        
        <nav className="flex flex-col">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(item.href))

            if (isActive) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-[#00FF41] border-l-2 border-[#00FF41] bg-[#131313] pl-4 py-3 transition-none flex items-center gap-3 uppercase tracking-tighter text-sm"
                  style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
                >
                  <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                  {item.label}
                </Link>
              )
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className="text-zinc-500 hover:text-[#00FF41] hover:bg-[#131313] pl-4 py-3 border-l-2 border-transparent transition-none flex items-center gap-3 uppercase tracking-tighter text-sm"
                style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
              >
                <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                {item.label}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="px-4">
        <button
          onClick={handleLogout}
          className="w-full text-zinc-500 hover:text-[#00FF41] hover:bg-[#131313] py-3 transition-none flex items-center justify-center gap-3 uppercase tracking-tighter text-sm bg-transparent border border-[#353534]"
          style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
        >
          <span className="material-symbols-outlined text-[20px]">logout</span>
          LOGOUT
        </button>
      </div>
    </aside>
  )
}

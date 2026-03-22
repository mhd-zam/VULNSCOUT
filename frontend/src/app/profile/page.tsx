'use client'

import { useEffect, useState } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'
import { createSupabaseClient } from '@/lib/supabase'
import { User, Mail, Shield, Calendar, Key, Loader2, LogOut, Zap, Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { formatDate } from '@/lib/utils'
import { userApi } from '@/lib/api'

interface UserProfile {
  id: string
  email: string
  name?: string
  created_at?: string
  provider?: string
}

export default function ProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [updatingPassword, setUpdatingPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isPro, setIsPro] = useState(false)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [upgrading, setUpgrading] = useState(false)

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const supabase = createSupabaseClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          setUser({
            id: user.id,
            email: user.email || '',
            name: user.user_metadata?.full_name,
            created_at: user.created_at,
            provider: user.app_metadata?.provider,
          })
        }
        try {
          const me = await userApi.getMe()
          setIsPro(me.is_pro)
        } catch (_) {}
      } catch (error) {
        toast.error('Failed to load profile')
      } finally {
        setLoading(false)
      }
    }
    fetchUser()
  }, [])

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }

    setUpdatingPassword(true)
    try {
      const supabase = createSupabaseClient()
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
      toast.success('Password updated successfully')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error: any) {
      toast.error(error.message || 'Failed to update password')
    } finally {
      setUpdatingPassword(false)
    }
  }

  const handleUpgrade = async () => {
    setUpgrading(true)
    try {
      await userApi.upgradeToPro()
      setIsPro(true)
      setShowUpgradeModal(false)
      toast.success('Upgraded to Pro! Enjoy unlimited scans.')
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Upgrade failed. Please try again.')
    } finally {
      setUpgrading(false)
    }
  }

  const handleLogout = async () => {
    try {
      const supabase = createSupabaseClient()
      await supabase.auth.signOut()
    } catch (e) { /* ignore */ }
    router.push('/login')
  }

  /* Loading */
  if (loading) {
    return (
      <div className="flex min-h-screen bg-[#0a0a0a]" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
        <Sidebar />
        <div className="flex-1 ml-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#00FF41]" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-[#0a0a0a] text-[#e5e2e1] font-sans selection:bg-[#00ff41] selection:text-black" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        <Header title="PROFILE" subtitle="MANAGE YOUR ACCOUNT SETTINGS" />

        <main className="flex-1 p-8 pt-24 bg-[#0a0a0a]">
          {/* Page heading */}
          <h1 className="text-2xl font-bold uppercase tracking-widest mb-8 text-[#00FF41]">
            PROFILE &amp; SETTINGS
          </h1>

          <div className="max-w-3xl space-y-6">

            {/* Account Info Card */}
            <div className="p-8 brutalist-border bg-[#131313]">
              <h2 className="text-sm font-bold uppercase tracking-widest mb-8 text-white">
                ACCOUNT INFORMATION
              </h2>

              <div className="flex items-start gap-6 mb-8">
                {/* Avatar */}
                <div className="w-20 h-20 flex items-center justify-center flex-shrink-0 brutalist-border bg-[#0e0e0e]">
                  <span className="material-symbols-outlined text-[40px] text-[#00FF41]">account_circle</span>
                </div>

                <div>
                  <p className="text-2xl font-bold uppercase tracking-widest text-[#00FF41] mb-2">
                    {user?.name || 'USER'}
                  </p>
                  <p className="flex items-center gap-2 text-sm font-mono text-zinc-400 mb-2">
                    <span className="material-symbols-outlined text-[16px] text-zinc-500">mail</span>
                    {user?.email}
                  </p>
                  {user?.provider && (
                    <p className="text-xs uppercase tracking-tighter flex items-center gap-2 text-zinc-500 font-bold">
                      <span className="material-symbols-outlined text-[14px]">shield</span>
                      SIGNED IN VIA {user.provider}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-6 border-t border-[#353534]">
                <div>
                  <p className="text-[10px] mb-2 uppercase tracking-[0.2em] font-bold text-zinc-500">USER ID</p>
                  <p className="text-sm font-mono text-zinc-300">
                    {user?.id?.slice(0, 12)}...
                  </p>
                </div>
                {user?.created_at && (
                  <div>
                    <p className="text-[10px] mb-2 uppercase tracking-[0.2em] font-bold text-zinc-500">MEMBER SINCE</p>
                    <p className="text-sm font-mono text-zinc-300 flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-zinc-500">calendar_today</span>
                      {formatDate(user.created_at)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Change Password */}
            {user?.provider === 'email' && (
              <div className="p-8 brutalist-border bg-[#131313]">
                <h2 className="text-sm font-bold uppercase tracking-widest mb-8 flex items-center gap-3 text-white">
                  <span className="material-symbols-outlined text-[20px] text-zinc-500">password</span>
                  CHANGE PASSWORD
                </h2>

                <form onSubmit={handleUpdatePassword} className="space-y-6">
                  <div>
                    <label className="block text-xs uppercase tracking-widest font-bold mb-3 text-zinc-400">
                      NEW PASSWORD
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="MIN. 8 CHARACTERS"
                      className="w-full bg-[#0a0a0a] border border-[#353534] text-white p-4 text-sm font-mono focus:border-[#00FF41] focus:ring-1 focus:ring-[#00FF41] outline-none transition-none placeholder:text-zinc-700"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-widest font-bold mb-3 text-zinc-400">
                      CONFIRM PASSWORD
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="REPEAT NEW PASSWORD"
                      className="w-full bg-[#0a0a0a] border border-[#353534] text-white p-4 text-sm font-mono focus:border-[#00FF41] focus:ring-1 focus:ring-[#00FF41] outline-none transition-none placeholder:text-zinc-700"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={updatingPassword}
                    className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-[#00FF41] text-black font-bold uppercase tracking-widest text-sm hover:bg-[#00e639] transition-none disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {updatingPassword ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        UPDATING...
                      </>
                    ) : (
                      'UPDATE PASSWORD'
                    )}
                  </button>
                </form>
              </div>
            )}

            {/* Subscription / Plan Card */}
            <div className="p-8 brutalist-border bg-[#131313]">
              <h2 className="text-sm font-bold uppercase tracking-widest mb-8 text-white">
                SUBSCRIPTION
              </h2>

              {isPro ? (
                <div className="flex items-center gap-4 p-6 border border-[#00FF41]/30 bg-[#00FF41]/5 relative overflow-hidden">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#00FF41]"></div>
                  <div className="w-12 h-12 flex items-center justify-center flex-shrink-0 bg-[#00FF41]/10 brutalist-border">
                    <span className="material-symbols-outlined text-[#00FF41]">bolt</span>
                  </div>
                  <div>
                    <p className="font-bold uppercase tracking-widest text-[#00FF41] flex items-center gap-3 mb-1">
                      PRO PLAN
                      <span className="text-[10px] px-2 py-0.5 bg-[#00FF41] text-black font-bold uppercase tracking-widest">
                        ACTIVE
                      </span>
                    </p>
                    <p className="text-sm font-mono text-zinc-400">Unlimited scans per day</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between p-6 brutalist-border bg-[#0e0e0e]">
                  <div>
                    <p className="font-bold uppercase tracking-widest text-white mb-1">FREE PLAN</p>
                    <p className="text-sm font-mono text-zinc-500">10 scans per day</p>
                  </div>
                  <button
                    onClick={() => setShowUpgradeModal(true)}
                    className="px-6 py-3 border border-[#00FF41] text-[#00FF41] font-bold uppercase tracking-widest text-sm hover:bg-[#00FF41] hover:text-black transition-none"
                  >
                    UPGRADE TO PRO
                  </button>
                </div>
              )}
            </div>

            {/* Sign Out */}
            <div className="p-8 brutalist-border bg-[#131313] border-l-4 border-l-error">
              <h2 className="text-sm font-bold uppercase tracking-widest mb-6 text-error">
                ACCOUNT ACTIONS
              </h2>
              <button
                onClick={handleLogout}
                className="flex items-center justify-center gap-3 px-8 py-4 w-full sm:w-auto bg-error-container/10 border border-error/30 text-error font-bold uppercase tracking-widest text-sm hover:bg-error hover:text-white transition-none"
              >
                <LogOut className="w-4 h-4" />
                SIGN OUT
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* Upgrade Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 bg-black/90 backdrop-blur-sm">
          <div className="w-full max-w-md p-8 brutalist-border bg-[#0a0a0a] relative before:absolute before:inset-0 before:pointer-events-none before:border-[1px] before:border-[#00FF41]/20">
            {/* Modal header */}
            <div className="flex items-center justify-between mb-8 border-b border-[#353534] pb-6">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[24px] text-[#00FF41]">bolt</span>
                <h2 className="text-base font-bold uppercase tracking-widest text-[#00FF41]">
                  UPGRADE TO PRO
                </h2>
              </div>
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="text-zinc-500 hover:text-white transition-none"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Features checklist */}
            <div className="space-y-4 mb-8 font-mono text-sm text-zinc-300">
              {[
                'Unlimited scans per day',
                'Priority scan queue',
                'Advanced AI vulnerability analysis',
                'Full PDF reports',
                'Email alerts for critical findings',
              ].map((feature) => (
                <div key={feature} className="flex items-center gap-4">
                  <div className="w-6 h-6 flex items-center justify-center flex-shrink-0 bg-[#00FF41]/10 border border-[#00FF41]/30 text-[#00FF41]">
                    <Check className="w-4 h-4" />
                  </div>
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            {/* Price display */}
            <div className="p-6 mb-8 bg-[#131313] brutalist-border text-center">
              <p className="text-4xl font-bold tracking-tighter text-[#00FF41] mb-2">
                $19 <span className="text-sm font-mono text-zinc-500 uppercase tracking-widest font-normal">/ MONTH</span>
              </p>
              <p className="text-xs uppercase tracking-widest font-bold text-zinc-600">Cancel anytime</p>
            </div>

            {/* Upgrade button */}
            <button
               onClick={handleUpgrade}
               disabled={upgrading}
               className="w-full py-4 bg-[#00FF41] text-black font-bold uppercase tracking-widest text-sm flex items-center justify-center gap-3 hover:bg-[#00e639] transition-none disabled:opacity-50 disabled:cursor-not-allowed"
             >
               {upgrading ? (
                 <>
                   <Loader2 className="w-5 h-5 animate-spin" />
                   PROCESSING...
                 </>
               ) : (
                 <>
                   <span className="material-symbols-outlined text-[20px]">bolt</span>
                   UPGRADE NOW
                 </>
               )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

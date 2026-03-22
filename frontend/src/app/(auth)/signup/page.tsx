'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createSupabaseClient } from '@/lib/supabase'
import { toast } from 'sonner'

export default function SignupPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const passwordStrength = (): { strength: number; label: string; color: string; width: string } => {
    let score = 0
    if (password.length >= 8) score++
    if (/[A-Z]/.test(password)) score++
    if (/[0-9]/.test(password)) score++
    if (/[^A-Za-z0-9]/.test(password)) score++

    if (score <= 1) return { strength: score, label: 'Vulnerable', color: '#ef4444', width: 'w-1/4' }
    if (score === 2) return { strength: score, label: 'Moderate', color: '#f59e0b', width: 'w-1/2' }
    if (score === 3) return { strength: score, label: 'Operational', color: '#00FF41', width: 'w-2/3' }
    return { strength: score, label: 'Fortified', color: '#00FF41', width: 'w-full' }
  }

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      setLoading(false)
      return
    }

    try {
      const supabase = createSupabaseClient()
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
        },
      })

      if (authError) {
        setError(authError.message)
        return
      }

      if (data.user) {
        if (data.session) {
          toast.success('Account created! Welcome to VulnScout.')
          router.push('/dashboard')
        } else {
          setSuccess(true)
        }
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGithubSignup = async () => {
    setLoading(true)
    try {
      const supabase = createSupabaseClient()
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'github',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      })
      if (error) setError(error.message)
    } catch (err) {
      setError('GitHub signup failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const strength = password ? passwordStrength() : null

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8"
        style={{
          background: '#0a0a0a',
          backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(59, 75, 55, 0.15) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      >
        <div className="w-full max-w-md bg-[#131313] border border-on-surface/20 p-8 relative">
          {/* Green corners */}
          <div className="absolute top-0 left-0 w-4 h-4 border-t border-l border-[#00FF41]" />
          <div className="absolute top-0 right-0 w-4 h-4 border-t border-r border-[#00FF41]" />
          <div className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-[#00FF41]" />
          <div className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-[#00FF41]" />

          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 border border-[#00FF41]/30 bg-[#00FF41]/5 flex items-center justify-center">
              <span className="material-symbols-outlined text-[#00FF41] text-3xl">check_circle</span>
            </div>
            <h1 className="font-mono font-bold text-2xl text-[#00FF41] uppercase tracking-widest mb-2"
              style={{ textShadow: '0 0 10px rgba(0,255,65,0.4)' }}
            >
              CHECK YOUR INBOX
            </h1>
            <p className="font-mono text-on-surface-variant/60 text-sm mb-6">
              We&apos;ve sent a confirmation link to{' '}
              <span className="text-[#00FF41]">{email}</span>.
              Click the link to activate your account.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 bg-primary-container text-on-primary font-mono font-bold py-3 px-6 tracking-widest text-xs uppercase hover:brightness-110 transition-all"
            >
              GO TO LOGIN
              <span className="material-symbols-outlined text-base">arrow_forward</span>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col"
      style={{
        background: '#0a0a0a',
        backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(59, 75, 55, 0.15) 1px, transparent 0)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* Material Symbols font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0"
      />

      {/* Fixed Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#131313] border-b border-[#3b4b37] h-14 flex items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-3 no-underline">
          <img src="/logo.png" alt="VulnScout Logo" className="w-8 h-8 object-contain" />
          <span className="text-xl font-black tracking-widest text-[#00FF41] font-mono">
            VULNSCOUT
          </span>
        </Link>
        <span className="material-symbols-outlined text-[#00FF41]/60 text-xl">terminal</span>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center pt-14 pb-14 px-4">
        {/* Main Card */}
        <div className="w-full max-w-md bg-[#131313] border border-on-surface/20 p-8 relative">
          {/* Decorative green corners */}
          <div className="absolute top-0 left-0 w-4 h-4 border-t border-l border-[#00FF41]" />
          <div className="absolute top-0 right-0 w-4 h-4 border-t border-r border-[#00FF41]" />
          <div className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-[#00FF41]" />
          <div className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-[#00FF41]" />

          {/* Title */}
          <div className="mb-6">
            <h1
              className="text-2xl font-mono font-bold text-[#00FF41] uppercase tracking-widest mb-1"
              style={{ textShadow: '0 0 10px rgba(0,255,65,0.4)' }}
            >
              CREATE ACCOUNT
            </h1>
            <p className="text-xs font-mono text-on-surface-variant/60 uppercase tracking-widest">
              Initialization: User_Provisioning_v2.04
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 bg-error-container/10 border border-error/30 text-error p-3 mb-4 font-mono text-xs">
              <span className="material-symbols-outlined text-base">error</span>
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSignup} className="flex flex-col gap-4">
            {/* Full Name */}
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-on-surface-variant mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John_Doe"
                className="w-full bg-surface-container-lowest border border-outline-variant focus:border-[#00FF41] focus:outline-none font-mono p-3 text-on-surface text-sm placeholder:text-on-surface-variant/40 transition-colors"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-on-surface-variant mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@vulnscout.io"
                required
                className="w-full bg-surface-container-lowest border border-outline-variant focus:border-[#00FF41] focus:outline-none font-mono p-3 text-on-surface text-sm placeholder:text-on-surface-variant/40 transition-colors"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-on-surface-variant mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full bg-surface-container-lowest border border-outline-variant focus:border-[#00FF41] focus:outline-none font-mono p-3 pr-10 text-on-surface text-sm placeholder:text-on-surface-variant/40 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/50 hover:text-on-surface-variant transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>

              {/* Password Strength Bar */}
              {strength && password && (
                <div className="mt-2">
                  <div className="h-1 w-full bg-surface-container-high overflow-hidden">
                    <div
                      className={`h-full ${strength.width} transition-all duration-300`}
                      style={{
                        backgroundColor: strength.color,
                        boxShadow: strength.color === '#00FF41' ? '0 0 8px #00FF41' : 'none',
                      }}
                    />
                  </div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] mt-1"
                    style={{ color: strength.color }}
                  >
                    Strength: {strength.label}
                  </p>
                </div>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary-container text-on-primary font-mono font-bold py-4 tracking-widest text-xs uppercase hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                  INITIALIZING...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  CREATE ACCOUNT
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </span>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-on-surface/10" />
            <span className="font-mono text-[10px] tracking-widest text-on-surface-variant/50">OR</span>
            <div className="flex-1 h-px bg-on-surface/10" />
          </div>

          {/* GitHub OAuth */}
          <button
            onClick={handleGithubSignup}
            disabled={loading}
            className="w-full border border-on-surface/40 bg-transparent font-mono font-bold py-3 text-xs tracking-widest text-on-surface uppercase flex items-center justify-center gap-2 hover:bg-on-surface/5 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-base">code</span>
            CONTINUE WITH GITHUB
          </button>
        </div>

        {/* Tactical Overlay - Desktop Only */}
        <div className="hidden xl:block fixed top-20 right-10 font-mono text-[10px] text-on-surface-variant/40 border border-on-surface/10 bg-[#131313]/80 backdrop-blur-sm p-4 w-48">
          <div className="text-[#00FF41]/60 uppercase tracking-widest text-[9px] mb-3 pb-2 border-b border-on-surface/10">
            NETWORK_STATUS
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-on-surface-variant/30">PING</span>
              <span className="text-[#00FF41]/50">12ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant/30">ENCRYPT</span>
              <span className="text-[#00FF41]/50">AES-256</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant/30">PORT</span>
              <span className="text-[#00FF41]/50">443</span>
            </div>
          </div>
        </div>
      </main>

      {/* Fixed Footer */}
      <footer className="fixed bottom-0 left-0 right-0 z-50 bg-[#0e0e0e] border-t border-[#3b4b37] h-12 flex items-center justify-between px-6">
        <span className="font-mono text-[10px] tracking-widest text-on-surface-variant/40 uppercase">
          System Access: VulnScout &copy; 2024
        </span>
        <span className="font-mono text-[10px] tracking-widest text-on-surface-variant/40 uppercase">
          Already registered?{' '}
          <Link href="/login" className="text-[#00FF41] hover:text-[#33FF6B] no-underline transition-colors">
            SIGN_IN
          </Link>
        </span>
      </footer>
    </div>
  )
}

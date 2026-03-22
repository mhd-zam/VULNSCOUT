'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createSupabaseClient } from '@/lib/supabase'
import { toast } from 'sonner'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const supabase = createSupabaseClient()
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (authError) {
        setError(authError.message)
        return
      }

      if (data.session) {
        toast.success('Welcome back!')
        router.push('/dashboard')
        router.refresh()
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGithubLogin = async () => {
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
      setError('GitHub login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen relative flex flex-col"
      style={{
        background: '#0e0e0e',
        backgroundImage: 'radial-gradient(circle at 2px 2px, #1a1a1a 1px, transparent 0)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* ── Fixed Header ── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#131313] border-b border-[#3b4b37]/20">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 no-underline">
            <img src="/logo.png" alt="VulnScout Logo" className="w-6 h-6 object-contain" />
            <span className="font-mono text-[#00FF41] text-sm font-bold tracking-[0.2em] uppercase">
              VULNSCOUT
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[#00FF41]/60 text-xl">terminal</span>
            <span className="material-symbols-outlined text-[#00FF41]/60 text-xl">security</span>
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="flex-1 flex items-center justify-center px-4 pt-14 pb-14">
        <div className="w-full max-w-md relative">
          {/* ── Login Card ── */}
          <div className="relative bg-surface-container-lowest border border-outline-variant p-8 md:p-12">
            {/* Decorative corners */}
            <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[#00FF41]" />
            <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[#00FF41]" />
            <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[#00FF41]" />
            <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[#00FF41]" />

            {/* Shield icon */}
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 border border-outline-variant bg-[#00FF41]/5 flex items-center justify-center">
                <img src="/logo.png" alt="VulnScout Logo" className="w-10 h-10 object-contain shadow-[0_0_15px_rgba(0,255,65,0.2)]" />
              </div>
            </div>

            {/* Title */}
            <div className="text-center mb-8">
              <h1 className="font-mono text-2xl font-bold text-[#00FF41] tracking-widest uppercase mb-1">
                WELCOME BACK
              </h1>
              <p className="font-mono text-[10px] text-outline tracking-tight uppercase">
                // AUTHORIZATION REQUIRED
              </p>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 bg-error-container/20 border border-error/30 text-error px-4 py-3 mb-6 font-mono text-xs">
                <span className="material-symbols-outlined text-base">error</span>
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-5">
              {/* Email */}
              <div>
                <label className="block font-mono text-[10px] uppercase text-[#00FF41] tracking-widest mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="USER@TERMINAL"
                  required
                  className="w-full bg-[#131313] border border-outline-variant p-4 font-mono text-sm text-on-surface placeholder:text-outline focus:border-[#00FF41] focus:outline-none transition-colors"
                />
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-mono text-[10px] uppercase text-[#00FF41] tracking-widest">
                    Password
                  </label>
                  <a href="#" className="font-mono text-[10px] uppercase text-[#00FF41] tracking-widest hover:underline">
                    Forgot?
                  </a>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    required
                    className="w-full bg-[#131313] border border-outline-variant p-4 pr-12 font-mono text-sm text-on-surface placeholder:text-outline focus:border-[#00FF41] focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-outline hover:text-[#00FF41] transition-colors bg-transparent border-none cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-lg">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary-container text-on-primary font-mono font-bold py-4 uppercase tracking-[0.2em] text-sm border-none cursor-pointer hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'AUTHENTICATING...' : 'SIGN IN'}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-4 my-6">
              <div className="flex-1 h-px bg-outline-variant" />
              <span className="font-mono text-[10px] text-outline tracking-widest uppercase">OR</span>
              <div className="flex-1 h-px bg-outline-variant" />
            </div>

            {/* GitHub OAuth */}
            <button
              onClick={handleGithubLogin}
              disabled={loading}
              className="w-full border border-on-surface text-on-surface font-mono py-4 uppercase text-xs tracking-widest bg-transparent cursor-pointer hover:bg-on-surface/5 transition-colors flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg width="18" height="18" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 0C4.477 0 0 4.484 0 10.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0110 4.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.203 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0020 10.017C20 4.484 15.522 0 10 0z" clipRule="evenodd" />
              </svg>
              CONTINUE WITH GITHUB
            </button>

            {/* Sign up link */}
            <p className="text-center text-outline mt-8 font-mono text-xs">
              Don&apos;t have an account?{' '}
              <Link href="/signup" className="text-[#00FF41] no-underline font-bold hover:underline">
                Sign Up
              </Link>
            </p>
          </div>

          {/* Decorative readout */}
          <div className="absolute -bottom-8 right-0 font-mono text-[9px] text-outline/40 tracking-wider text-right leading-relaxed">
            <div>LAT: 40.7128 // LON: -74.0060</div>
            <div>AUTH_V: 4.2.1-STABLE</div>
          </div>
        </div>
      </main>

      {/* ── Fixed Footer ── */}
      <footer className="fixed bottom-0 left-0 right-0 z-50 bg-[#0e0e0e] border-t border-[#3b4b37]/20">
        <div className="max-w-7xl mx-auto px-6 h-10 flex items-center justify-between">
          <span className="font-mono text-[9px] text-outline/50 tracking-wider uppercase">
            &copy;2024 VULNSCOUT_TERMINAL // ENCRYPTED_CONNECTION
          </span>
          <div className="flex items-center gap-6">
            <a href="#" className="font-mono text-[9px] text-outline/50 tracking-wider uppercase hover:text-[#00FF41] transition-colors no-underline">
              PROTOCOL
            </a>
            <a href="#" className="font-mono text-[9px] text-outline/50 tracking-wider uppercase hover:text-[#00FF41] transition-colors no-underline">
              CLEARANCE
            </a>
            <a href="#" className="font-mono text-[9px] text-outline/50 tracking-wider uppercase hover:text-[#00FF41] transition-colors no-underline">
              SYSTEM_STATUS
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}

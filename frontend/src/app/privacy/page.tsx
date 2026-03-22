import Link from 'next/link'
import { Shield, ArrowLeft } from 'lucide-react'

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#e5e2e1] selection:bg-[#00ff41] selection:text-black" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
      {/* Top nav */}
      <nav className="px-6 py-4 flex items-center justify-between border-b border-[#353534] bg-[#0a0a0a]">
        <Link href="/" className="flex items-center gap-3">
          <img src="/logo.png" alt="VulnScout Logo" className="w-8 h-8 object-contain" />
          <span className="font-bold text-sm uppercase tracking-widest text-[#e5e2e1]">
            VULNSCOUT
          </span>
        </Link>
        <Link
          href="/"
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest px-4 py-2 border border-[#353534] text-zinc-400 hover:text-white hover:border-zinc-500 transition-none"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          BACK TO HOME
        </Link>
      </nav>

      {/* Content */}
      <div className="max-w-3xl mx-auto my-12 p-8 brutalist-border bg-[#131313]">
        <h1 className="text-3xl font-bold uppercase tracking-widest mb-2 text-[#00FF41]">
          PRIVACY POLICY
        </h1>
        <p className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-10">
          LAST UPDATED: JANUARY 2025
        </p>

        <div className="space-y-10">
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              1. INFORMATION WE COLLECT
            </h2>
            <h3 className="text-sm font-bold uppercase tracking-widest mb-2 text-white">
              ACCOUNT INFORMATION
            </h3>
            <p className="mb-4 text-sm font-mono leading-relaxed text-zinc-400">
              When you create an account, we collect your email address and name (if provided).
              If you sign in with GitHub or Google, we receive basic profile information from those providers.
            </p>
            <h3 className="text-sm font-bold uppercase tracking-widest mb-2 text-white">
              SCAN DATA
            </h3>
            <p className="text-sm font-mono leading-relaxed text-zinc-400">
              We store the targets you scan, scan configurations, and the vulnerability results.
              Any code you submit for analysis is temporarily stored and deleted after 24 hours.
            </p>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              2. HOW WE USE YOUR INFORMATION
            </h2>
            <ul className="list-disc ml-6 space-y-2 text-sm font-mono leading-relaxed text-zinc-400 marker:text-[#00FF41]">
              <li>To provide and improve the VulnScout service</li>
              <li>To authenticate and identify you securely</li>
              <li>To generate AI-powered fix suggestions using Google Gemini</li>
              <li>To enforce rate limits and prevent abuse</li>
              <li>To send important service notifications</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              3. DATA RETENTION
            </h2>
            <ul className="list-disc ml-6 space-y-2 text-sm font-mono leading-relaxed text-zinc-400 marker:text-[#00FF41]">
              <li><strong className="text-white uppercase tracking-widest">Code submissions:</strong> Deleted within 24 hours</li>
              <li><strong className="text-white uppercase tracking-widest">Scan results:</strong> Retained for 90 days, then purged</li>
              <li><strong className="text-white uppercase tracking-widest">Account data:</strong> Retained while your account is active</li>
              <li><strong className="text-white uppercase tracking-widest">Logs:</strong> Retained for 30 days for debugging purposes</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              4. THIRD-PARTY SERVICES
            </h2>
            <p className="mb-4 text-sm font-mono leading-relaxed text-zinc-400">
              We use the following third-party services:
            </p>
            <ul className="list-disc ml-6 space-y-2 text-sm font-mono leading-relaxed text-zinc-400 marker:text-[#00FF41]">
              <li><strong className="text-white uppercase tracking-widest">Supabase:</strong> Authentication and user management</li>
              <li><strong className="text-white uppercase tracking-widest">Google Gemini:</strong> AI-powered vulnerability fix suggestions</li>
              <li><strong className="text-white uppercase tracking-widest">OSV.dev:</strong> Open-source vulnerability database queries</li>
            </ul>
            <p className="mt-4 text-sm font-mono leading-relaxed text-zinc-400">
              When you request an AI fix suggestion, relevant vulnerability information is sent to Google's Gemini API.
              No personally identifiable information is included.
            </p>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              5. DATA SECURITY
            </h2>
            <p className="text-sm font-mono leading-relaxed text-zinc-400">
              All data is encrypted in transit using TLS 1.3. Scan results are stored encrypted at rest.
              We follow security best practices including regular audits and access controls.
            </p>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              6. YOUR RIGHTS
            </h2>
            <p className="mb-4 text-sm font-mono leading-relaxed text-zinc-400">
              You have the right to:
            </p>
            <ul className="list-disc ml-6 space-y-2 text-sm font-mono leading-relaxed text-zinc-400 marker:text-[#00FF41]">
              <li>Access your data by contacting us</li>
              <li>Delete your account and all associated data</li>
              <li>Export your scan history</li>
              <li>Opt out of non-essential communications</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              7. COOKIES
            </h2>
            <p className="text-sm font-mono leading-relaxed text-zinc-400">
              We use essential cookies for authentication and session management only.
              We do not use tracking or advertising cookies.
            </p>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              8. CONTACT
            </h2>
            <p className="text-sm font-mono leading-relaxed text-zinc-400">
              For privacy questions or data requests, contact our Privacy Team at{' '}
              <a
                href="mailto:privacy@vulnscout.app"
                className="text-white underline hover:text-[#00FF41] transition-none"
              >
                privacy@vulnscout.app
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}

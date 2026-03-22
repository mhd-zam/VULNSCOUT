import Link from 'next/link'
import { Shield, ArrowLeft } from 'lucide-react'

export default function TermsPage() {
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
          TERMS OF SERVICE
        </h1>
        <p className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-10">
          LAST UPDATED: JANUARY 2025
        </p>

        <div className="space-y-10">
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              1. ACCEPTANCE OF TERMS
            </h2>
            <p className="text-sm font-mono leading-relaxed text-zinc-400">
              By accessing or using VulnScout ("the Service"), you agree to be bound by these Terms of Service.
              If you do not agree to these terms, please do not use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              2. AUTHORIZED USE ONLY
            </h2>
            <div className="mb-4 p-4 border border-error/50 bg-error-container/10">
              <p className="text-sm font-bold uppercase tracking-widest text-error">
                CRITICAL: You may only scan targets that you own or have explicit written authorization to test.
              </p>
            </div>
            <p className="mb-4 text-sm font-mono leading-relaxed text-zinc-400">
              Unauthorized scanning of computer systems is illegal under the Computer Fraud and Abuse Act (CFAA),
              the UK Computer Misuse Act, and equivalent laws worldwide. VulnScout is designed for legitimate
              security testing only.
            </p>
            <p className="text-sm font-mono leading-relaxed text-zinc-400">
              By using VulnScout, you affirm that:
            </p>
            <ul className="list-disc ml-6 mt-2 space-y-2 text-sm font-mono leading-relaxed text-zinc-400 marker:text-[#00FF41]">
              <li>You are the owner of the target system, or</li>
              <li>You have explicit written permission from the system owner, or</li>
              <li>You are performing a bug bounty scan within the scope defined by the program</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              3. PROHIBITED ACTIVITIES
            </h2>
            <p className="text-sm font-mono leading-relaxed text-zinc-400">
              You agree not to use the Service to:
            </p>
            <ul className="list-disc ml-6 mt-2 space-y-2 text-sm font-mono leading-relaxed text-zinc-400 marker:text-[#00FF41]">
              <li>Scan any system without proper authorization</li>
              <li>Disrupt or degrade the availability of any service</li>
              <li>Conduct denial of service attacks</li>
              <li>Violate any applicable laws or regulations</li>
              <li>Scan critical infrastructure without authorization</li>
              <li>Resell or redistribute scan results without permission</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              4. DATA RETENTION
            </h2>
            <p className="text-sm font-mono leading-relaxed text-zinc-400">
              Code submitted for analysis is stored temporarily for up to 24 hours and then permanently deleted.
              Scan results (vulnerability reports) are retained for up to 90 days and then purged.
              We do not sell or share your scan data with third parties.
            </p>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              5. SERVICE LIMITATIONS
            </h2>
            <p className="text-sm font-mono leading-relaxed text-zinc-400">
              VulnScout provides automated security scanning as a tool to assist developers and security professionals.
              The Service does not guarantee that all vulnerabilities will be detected. No automated tool can
              replace professional security assessments.
            </p>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              6. DISCLAIMER OF WARRANTIES
            </h2>
            <p className="text-sm font-mono leading-relaxed text-zinc-400">
              The Service is provided "as is" without any warranties, express or implied. VulnScout does not
              warrant that the Service will be error-free or that results will be accurate or complete.
            </p>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              7. LIMITATION OF LIABILITY
            </h2>
            <p className="text-sm font-mono leading-relaxed text-zinc-400">
              VulnScout shall not be liable for any indirect, incidental, special, consequential, or punitive
              damages resulting from your use of the Service. Our total liability shall not exceed the amount
              you paid for the Service in the preceding 12 months.
            </p>
          </section>

          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-4 text-[#00FF41]">
              8. CONTACT
            </h2>
            <p className="text-sm font-mono leading-relaxed text-zinc-400">
              For questions about these terms, contact us at{' '}
              <a
                href="mailto:legal@vulnscout.app"
                className="text-white underline hover:text-[#00FF41] transition-none"
              >
                legal@vulnscout.app
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}

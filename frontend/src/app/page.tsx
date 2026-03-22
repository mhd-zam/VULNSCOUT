'use client'

import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-on-surface font-body selection:bg-primary-container selection:text-on-primary-container">
      {/* ── TopNavBar ── */}
      <header className="bg-[#0a0a0a] border-b border-white/20 fixed top-0 left-0 right-0 z-50">
        <nav className="flex justify-between items-center w-full px-6 h-16 max-w-full mx-auto">
          <Link href="/" className="flex items-center gap-3 text-xl font-mono font-bold text-white tracking-tighter">
            <img src="/logo.png" alt="VulnScout Logo" className="w-8 h-8 object-contain" />
            VULNSCOUT
          </Link>
          <div className="hidden md:flex gap-8 items-center">
            <a className="font-headline uppercase tracking-[0.2em] font-bold text-[#00FF41] border-b-2 border-[#00FF41] pb-1 hover:text-[#00FF41] hover:bg-white/5 transition-colors duration-100 text-sm" href="#features">
              FEATURES
            </a>
            <a className="font-headline uppercase tracking-[0.2em] font-bold text-white/70 hover:text-[#00FF41] hover:bg-white/5 transition-colors duration-100 text-sm" href="#how-it-works">
              HOW IT WORKS
            </a>
            <a className="font-headline uppercase tracking-[0.2em] font-bold text-white/70 hover:text-[#00FF41] hover:bg-white/5 transition-colors duration-100 text-sm" href="#pricing">
              PRICING
            </a>
          </div>
          <Link
            href="/signup"
            className="bg-primary-container text-on-primary-fixed font-headline uppercase tracking-[0.2em] font-bold px-6 py-2 active:scale-95 duration-75 text-sm"
          >
            GET STARTED
          </Link>
        </nav>
      </header>

      <main className="pt-24 px-6 max-w-7xl mx-auto space-y-16 pb-24">
        {/* ── Hero Section ── */}
        <section className="brutalist-border bg-surface-container-lowest grid md:grid-cols-2 overflow-hidden">
          <div className="p-8 md:p-12 flex flex-col justify-center border-b md:border-b-0 md:border-r border-white/20">
            <div className="flex items-center gap-2 mb-6">
              <span className="w-2 h-2 bg-[#00FF41] inline-block" />
              <span className="font-mono text-xs uppercase tracking-widest text-[#00FF41]">
                The #1 open-source vulnerability scanner
              </span>
            </div>
            <h1 className="font-headline text-4xl md:text-6xl font-bold uppercase tracking-tight leading-none mb-6">
              FIND AND FIX SECURITY VULNERABILITIES{' '}
              <span className="text-[#00FF41]">BEFORE THEY FIND YOU</span>
            </h1>
            <p className="text-on-surface-variant text-lg max-w-md mb-10 font-light">
              Engineered for high-frequency security audits. Scalable, open-source, and uncompromisingly technical.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/signup"
                className="bg-primary-container text-on-primary-fixed font-headline font-bold uppercase tracking-widest px-8 py-4 active:scale-95 transition-all text-sm"
              >
                GET STARTED
              </Link>
              <Link
                href="/login"
                className="border border-white/40 hover:border-white text-white font-headline font-bold uppercase tracking-widest px-8 py-4 active:scale-95 transition-all text-sm"
              >
                LEARN MORE
              </Link>
            </div>
          </div>
          <div className="relative min-h-[400px] bg-surface-container flex items-center justify-center overflow-hidden">
            <div
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage: 'radial-gradient(#00FF41 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            />
            <div className="relative z-10 p-12 w-full h-full flex items-center justify-center">
              <div className="brutalist-border w-64 h-80 relative flex items-center justify-center">
                <span
                  className="material-symbols-outlined text-[120px] text-[#00FF41]"
                  style={{ fontVariationSettings: "'FILL' 0" }}
                >
                  shield
                </span>
                <div className="absolute -top-4 -left-4 w-8 h-8 border-t-2 border-l-2 border-[#00FF41]" />
                <div className="absolute -bottom-4 -right-4 w-8 h-8 border-b-2 border-r-2 border-[#00FF41]" />
                <div className="absolute inset-4 border border-white/10 flex items-end p-4">
                  <span className="font-mono text-[10px] text-white/40 uppercase">
                    System_Active: Secure_Tunnel_01
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Social Proof ── */}
        <section className="text-center space-y-8 py-8">
          <h2 className="font-mono text-xs uppercase tracking-[0.4em] text-white/40">
            TRUSTED BY DEVELOPERS
          </h2>
          <div className="flex flex-wrap justify-center items-center gap-12 opacity-50 grayscale contrast-125">
            {['Vercel', 'Supabase', 'GitHub', 'Cloudflare'].map((name) => (
              <span
                key={name}
                className="font-headline text-sm uppercase tracking-[0.2em] text-white/60 font-bold"
              >
                {name}
              </span>
            ))}
          </div>
        </section>

        {/* ── Stats Row ── */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-0 border-l border-t border-white/20">
          {[
            { value: '99.2%', label: 'Detection Accuracy' },
            { value: '50K+', label: 'Scans Completed' },
            { value: '200+', label: 'Vulnerability Types' },
            { value: '24/7', label: 'Continuous Monitoring' },
          ].map((stat, i) => (
            <div
              key={i}
              className="brutalist-border !border-l-0 !border-t-0 p-8 space-y-2 bg-surface-container-low"
            >
              <div className="font-headline text-4xl font-bold text-[#00FF41] tracking-tighter">
                {stat.value}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-white/60">
                {stat.label}
              </div>
            </div>
          ))}
        </section>

        {/* ── Features Section ── */}
        <section id="features" className="space-y-12">
          <div className="flex flex-col md:flex-row justify-between items-end gap-6">
            <div className="max-w-xl">
              <h2 className="font-headline text-3xl font-bold uppercase tracking-widest mb-4">
                ENGINEERED FOR SUPREMACY
              </h2>
              <p className="text-on-surface-variant font-light">
                Deep inspection layers across your entire digital infrastructure. No blind spots. No compromises.
              </p>
            </div>
            <div className="font-mono text-[10px] text-white/20 uppercase tracking-[0.5em]">
              Module_Selection_v2.4
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: 'terminal',
                title: 'GitHub Repo Scanning',
                desc: 'Automated deep-code analysis for every pull request. Detect secrets, outdated dependencies, and logic flaws in real-time.',
                link: '> VIEW_DOCUMENTATION',
              },
              {
                icon: 'language',
                title: 'Domain Analysis',
                desc: 'Full perimeter mapping of your attack surface. Identify rogue subdomains, open ports, and misconfigured SSL certificates.',
                link: '> INITIALIZE_SCAN',
              },
              {
                icon: 'search_check',
                title: 'Code Review',
                desc: 'AI-assisted manual review queues. Prioritize high-risk blocks and remediate vulnerabilities with guided technical steps.',
                link: '> RUN_AUDIT',
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="brutalist-border p-8 bg-surface-container group hover:bg-surface-container-high transition-colors"
              >
                <div className="w-12 h-12 brutalist-border border-[#00FF41] flex items-center justify-center mb-8 group-hover:bg-[#00FF41]/10 transition-colors">
                  <span className="material-symbols-outlined text-[#00FF41]">{feature.icon}</span>
                </div>
                <h3 className="font-headline text-xl font-bold uppercase tracking-widest mb-4">
                  {feature.title}
                </h3>
                <p className="text-on-surface-variant text-sm font-light leading-relaxed mb-6">
                  {feature.desc}
                </p>
                <span className="font-mono text-[10px] text-[#00FF41] uppercase tracking-widest hover:underline cursor-pointer">
                  {feature.link}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ── CTA Section ── */}
        <section className="brutalist-border bg-[#00FF41] p-12 text-on-primary-fixed flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-2xl text-center md:text-left">
            <h2 className="font-headline text-4xl font-extrabold uppercase tracking-tighter mb-4 leading-none">
              READY TO SECURE YOUR INFRASTRUCTURE?
            </h2>
            <p className="font-mono text-sm uppercase tracking-wide opacity-80">
              Join 5,000+ security engineers using VULNSCOUT daily.
            </p>
          </div>
          <Link
            href="/signup"
            className="bg-[#0a0a0a] text-[#00FF41] font-headline font-bold uppercase tracking-[0.2em] px-12 py-5 active:scale-95 transition-all whitespace-nowrap text-sm"
          >
            GET STARTED NOW
          </Link>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="bg-[#0a0a0a] border-t border-white/10 mt-12">
        <div className="flex flex-col md:flex-row justify-between items-center w-full px-6 py-8 gap-4 max-w-7xl mx-auto">
          <div className="flex items-center gap-3 text-lg font-bold text-white font-mono">
            <img src="/logo.png" alt="VulnScout Logo" className="w-6 h-6 object-contain grayscale" />
            VULNSCOUT
          </div>
          <div className="font-mono text-xs uppercase tracking-widest text-white/40">
            &copy; {new Date().getFullYear()} VULNSCOUT // SYSTEM_READY
          </div>
          <div className="flex gap-8">
            <Link className="font-mono text-xs uppercase tracking-widest text-white/40 hover:text-white transition-colors duration-100" href="/privacy">
              PRIVACY
            </Link>
            <Link className="font-mono text-xs uppercase tracking-widest text-white/40 hover:text-white transition-colors duration-100" href="/terms">
              TERMS
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

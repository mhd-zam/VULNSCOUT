import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from 'sonner'

export const metadata: Metadata = {
  title: 'VulnScout - Security Vulnerability Scanner',
  description: 'Automated security vulnerability scanning for your code repositories, domains, and APIs. Powered by AI.',
  keywords: ['security', 'vulnerability scanner', 'SAST', 'code analysis', 'CVE', 'penetration testing'],
  authors: [{ name: 'VulnScout' }],
  openGraph: {
    title: 'VulnScout - Security Vulnerability Scanner',
    description: 'Automated security vulnerability scanning powered by AI',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-[#0a0a0a] text-[#e5e2e1] font-body">
        {children}
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#131313',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#e5e2e1',
              fontFamily: 'Space Grotesk, system-ui, sans-serif',
              fontSize: '0.8rem',
              borderRadius: '0',
            },
          }}
        />
      </body>
    </html>
  )
}

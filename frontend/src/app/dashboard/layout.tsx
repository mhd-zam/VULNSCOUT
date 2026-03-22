import Sidebar from '@/components/layout/Sidebar'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen bg-[#0a0a0a] text-[#e5e2e1] font-sans selection:bg-[#00ff41] selection:text-black" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
      <Sidebar />
      <div className="flex-1 ml-64 flex flex-col min-h-screen bg-[#0a0a0a]">
        {children}
      </div>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FiHome, FiFileText, FiAlertTriangle, FiList } from 'react-icons/fi'

const navigation = [
  { name: 'Dashboard', href: '/', icon: FiHome },
  { name: 'Policy Management', href: '/policies', icon: FiFileText },
  { name: 'Violation Review', href: '/violations', icon: FiAlertTriangle },
  { name: 'Audit Log', href: '/audit', icon: FiList },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="flex h-screen w-64 flex-col bg-slate-900 text-white">
      <div className="flex h-16 items-center justify-center border-b border-slate-700">
        <h1 className="text-xl font-bold">Compliance Monitor Pro</h1>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navigation.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.name}
            </Link>
          )
        })}
      </nav>
      <div className="border-t border-slate-700 px-4 py-4">
        <div className="text-xs text-slate-400">
          <p className="font-medium">System Status</p>
          <p className="mt-1 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-green-500"></span>
            All Systems Operational
          </p>
        </div>
      </div>
    </div>
  )
}

'use client'

import { useState, useEffect } from 'react'
import { FiDownload, FiSearch, FiClock, FiUser, FiFileText } from 'react-icons/fi'
import { AuditLogEntry } from '@/lib/types'
import Sidebar from '@/components/Sidebar'

export default function AuditPage() {
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterAction, setFilterAction] = useState<'all' | 'scan' | 'confirm' | 'dismiss' | 'policy_upload' | 'notification'>('all')
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null)

  useEffect(() => {
    const stored = localStorage.getItem('compliance_audit_logs')
    if (stored) {
      setAuditLogs(JSON.parse(stored))
    }
  }, [])

  const filteredLogs = auditLogs.filter(log => {
    if (filterAction !== 'all' && log.action !== filterAction) return false
    if (searchTerm && !JSON.stringify(log).toLowerCase().includes(searchTerm.toLowerCase())) return false
    return true
  })

  const exportToCSV = () => {
    const headers = ['ID', 'Action', 'User', 'Timestamp', 'Details', 'Violation ID']
    const rows = filteredLogs.map(log => [
      log.id,
      log.action,
      log.userId,
      new Date(log.timestamp).toLocaleString(),
      log.details,
      log.violationId || 'N/A'
    ])

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `compliance-audit-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const getActionBadge = (action: string) => {
    const badges = {
      scan: 'bg-blue-100 text-blue-800',
      confirm: 'bg-green-100 text-green-800',
      dismiss: 'bg-slate-100 text-slate-800',
      policy_upload: 'bg-purple-100 text-purple-800',
      notification: 'bg-yellow-100 text-yellow-800',
    }
    return badges[action as keyof typeof badges] || 'bg-slate-100 text-slate-800'
  }

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'scan':
        return <FiSearch className="h-4 w-4" />
      case 'confirm':
      case 'dismiss':
        return <FiFileText className="h-4 w-4" />
      case 'policy_upload':
        return <FiFileText className="h-4 w-4" />
      case 'notification':
        return <FiClock className="h-4 w-4" />
      default:
        return <FiFileText className="h-4 w-4" />
    }
  }

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl p-8">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Audit Log</h1>
              <p className="mt-2 text-slate-600">Complete audit trail of all compliance actions and decisions</p>
            </div>
            <button
              onClick={exportToCSV}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              <FiDownload className="h-4 w-4" />
              Export to CSV
            </button>
          </div>

          <div className="mb-6 flex flex-wrap gap-4">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search audit logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value as any)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Actions</option>
              <option value="scan">Compliance Scans</option>
              <option value="confirm">Confirmations</option>
              <option value="dismiss">Dismissals</option>
              <option value="policy_upload">Policy Uploads</option>
              <option value="notification">Notifications</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            {/* Audit Trail Table */}
            <div className="lg:col-span-2">
              <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-6">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Audit Trail
                    <span className="ml-2 text-sm font-normal text-slate-600">
                      ({filteredLogs.length} entries)
                    </span>
                  </h2>
                </div>

                <div className="max-h-[800px] overflow-y-auto">
                  {filteredLogs.length === 0 ? (
                    <div className="p-12 text-center">
                      <FiFileText className="mx-auto h-12 w-12 text-slate-300" />
                      <p className="mt-4 text-sm text-slate-600">No audit logs found</p>
                      <p className="mt-1 text-xs text-slate-500">Logs will appear as actions are taken</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {filteredLogs.map((log) => (
                        <div
                          key={log.id}
                          onClick={() => setSelectedLog(log)}
                          className={`cursor-pointer p-4 transition-colors hover:bg-slate-50 ${
                            selectedLog?.id === log.id ? 'bg-blue-50' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${getActionBadge(log.action)}`}>
                                  {getActionIcon(log.action)}
                                  {log.action.replace('_', ' ').toUpperCase()}
                                </span>
                                <span className="text-xs text-slate-500">
                                  {new Date(log.timestamp).toLocaleString()}
                                </span>
                              </div>
                              <p className="mt-2 text-sm text-slate-900">{log.details}</p>
                              <div className="mt-2 flex items-center gap-4 text-xs text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <FiUser className="h-3 w-3" />
                                  {log.userId}
                                </span>
                                {log.violationId && (
                                  <span className="font-mono">{log.violationId}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Log Detail Panel */}
            <div className="lg:col-span-1">
              {selectedLog ? (
                <div className="sticky top-8 rounded-lg border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-200 p-6">
                    <h2 className="text-lg font-semibold text-slate-900">Log Details</h2>
                  </div>

                  <div className="p-6">
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500">Log ID</p>
                        <p className="mt-1 text-sm font-mono text-slate-900">{selectedLog.id}</p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-500">Action Type</p>
                        <span className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${getActionBadge(selectedLog.action)}`}>
                          {getActionIcon(selectedLog.action)}
                          {selectedLog.action.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-500">User</p>
                        <p className="mt-1 text-sm text-slate-900">{selectedLog.userId}</p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-500">Timestamp</p>
                        <p className="mt-1 text-sm text-slate-900">
                          {new Date(selectedLog.timestamp).toLocaleString()}
                        </p>
                      </div>

                      {selectedLog.violationId && (
                        <div>
                          <p className="text-xs font-medium text-slate-500">Violation ID</p>
                          <p className="mt-1 text-sm font-mono text-slate-900">{selectedLog.violationId}</p>
                        </div>
                      )}

                      <div>
                        <p className="text-xs font-medium text-slate-500">Details</p>
                        <p className="mt-1 text-sm text-slate-700">{selectedLog.details}</p>
                      </div>

                      {selectedLog.metadata && Object.keys(selectedLog.metadata).length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-slate-500">Metadata</p>
                          <div className="mt-2 rounded-lg bg-slate-50 p-3">
                            {Object.entries(selectedLog.metadata).map(([key, value]) => (
                              <div key={key} className="mb-1 text-xs">
                                <span className="font-medium text-slate-700">{key}:</span>{' '}
                                <span className="text-slate-600">{JSON.stringify(value)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="sticky top-8 rounded-lg border border-slate-200 bg-white p-12 text-center shadow-sm">
                  <FiFileText className="mx-auto h-12 w-12 text-slate-300" />
                  <p className="mt-4 text-sm text-slate-600">Select a log entry to view details</p>
                </div>
              )}
            </div>
          </div>

          {/* Summary Statistics */}
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Total Logs</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{auditLogs.length}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Confirmations</p>
              <p className="mt-2 text-2xl font-bold text-green-600">
                {auditLogs.filter(log => log.action === 'confirm').length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Dismissals</p>
              <p className="mt-2 text-2xl font-bold text-slate-600">
                {auditLogs.filter(log => log.action === 'dismiss').length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Scans Run</p>
              <p className="mt-2 text-2xl font-bold text-blue-600">
                {auditLogs.filter(log => log.action === 'scan').length}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

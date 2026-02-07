'use client'

import { useState, useEffect } from 'react'
import { FiCheck, FiX, FiAlertTriangle, FiCheckCircle } from 'react-icons/fi'
import { callAIAgent } from '@/lib/aiAgent'
import { AGENT_IDS, Violation } from '@/lib/types'
import Sidebar from '@/components/Sidebar'
import ViolationCard from '@/components/ViolationCard'

export default function ViolationsPage() {
  const [violations, setViolations] = useState<Violation[]>([])
  const [selectedViolation, setSelectedViolation] = useState<Violation | null>(null)
  const [processing, setProcessing] = useState(false)
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'confirmed' | 'dismissed'>('pending')
  const [filterCategory, setFilterCategory] = useState<'all' | 'financial' | 'hr' | 'data_privacy'>('all')
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'Low' | 'Medium' | 'High' | 'Critical'>('all')
  const [selectedViolations, setSelectedViolations] = useState<Set<string>>(new Set())
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [actionType, setActionType] = useState<'confirm' | 'dismiss' | null>(null)

  useEffect(() => {
    const stored = localStorage.getItem('compliance_violations')
    if (stored) {
      setViolations(JSON.parse(stored))
    }
  }, [])

  const filteredViolations = violations.filter(v => {
    if (filterStatus !== 'all' && v.status !== filterStatus) return false
    if (filterCategory !== 'all' && v.category !== filterCategory) return false
    if (filterSeverity !== 'all' && v.severity !== filterSeverity) return false
    return true
  })

  const toggleSelection = (violationId: string) => {
    const newSelected = new Set(selectedViolations)
    if (newSelected.has(violationId)) {
      newSelected.delete(violationId)
    } else {
      newSelected.add(violationId)
    }
    setSelectedViolations(newSelected)
  }

  const handleAction = async (action: 'confirm' | 'dismiss') => {
    if (!selectedViolation && selectedViolations.size === 0) return

    setProcessing(true)
    const violationsToProcess = selectedViolation
      ? [selectedViolation]
      : violations.filter(v => selectedViolations.has(v.id))

    try {
      for (const violation of violationsToProcess) {
        // Call Notification & Audit Agent
        const message = action === 'confirm'
          ? `Confirmed violation ${violation.id}: ${violation.type}. Send notification to compliance team and create audit log entry.`
          : `Dismissed violation ${violation.id}: ${violation.type}. Create audit log entry with dismissal reason.`

        const result = await callAIAgent(message, AGENT_IDS.NOTIFICATION_AUDIT)

        if (result.success) {
          // Update violation status
          const updated = violations.map(v =>
            v.id === violation.id
              ? {
                  ...v,
                  status: action === 'confirm' ? 'confirmed' : 'dismissed',
                  reviewedBy: 'Current User',
                  reviewedAt: new Date().toISOString(),
                  decision: action,
                }
              : v
          )

          setViolations(updated)
          localStorage.setItem('compliance_violations', JSON.stringify(updated))

          // Add to audit log
          const auditLogs = JSON.parse(localStorage.getItem('compliance_audit_logs') || '[]')
          auditLogs.unshift({
            id: `AUDIT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            action: action,
            violationId: violation.id,
            userId: 'Current User',
            timestamp: new Date().toISOString(),
            details: `${action === 'confirm' ? 'Confirmed' : 'Dismissed'} ${violation.category} violation: ${violation.type}`,
            metadata: {
              severity: violation.severity,
              category: violation.category,
              policyReference: violation.policyReference,
            },
          })
          localStorage.setItem('compliance_audit_logs', JSON.stringify(auditLogs))

          // Add activity
          const activity = JSON.parse(localStorage.getItem('compliance_activity') || '[]')
          activity.unshift(`${action === 'confirm' ? 'Confirmed' : 'Dismissed'} violation ${violation.id}`)
          localStorage.setItem('compliance_activity', JSON.stringify(activity.slice(0, 10)))
        }
      }

      setSelectedViolation(null)
      setSelectedViolations(new Set())
      setShowConfirmModal(false)
      setActionType(null)
    } catch (error) {
      console.error('Error processing violations:', error)
    } finally {
      setProcessing(false)
    }
  }

  const initiateAction = (action: 'confirm' | 'dismiss') => {
    setActionType(action)
    setShowConfirmModal(true)
  }

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900">Violation Review</h1>
            <p className="mt-2 text-slate-600">Review and take action on flagged compliance violations</p>
          </div>

          <div className="mb-6 flex items-center justify-between">
            <div className="flex flex-wrap gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="dismissed">Dismissed</option>
              </select>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value as any)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="all">All Categories</option>
                <option value="financial">Financial</option>
                <option value="hr">HR</option>
                <option value="data_privacy">Data Privacy</option>
              </select>

              <select
                value={filterSeverity}
                onChange={(e) => setFilterSeverity(e.target.value as any)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="all">All Severities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            {selectedViolations.size > 0 && (
              <div className="flex gap-2">
                <button
                  onClick={() => initiateAction('confirm')}
                  disabled={processing}
                  className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-700 disabled:bg-slate-300"
                >
                  <FiCheck className="h-4 w-4" />
                  Confirm ({selectedViolations.size})
                </button>
                <button
                  onClick={() => initiateAction('dismiss')}
                  disabled={processing}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:bg-slate-300"
                >
                  <FiX className="h-4 w-4" />
                  Dismiss ({selectedViolations.size})
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            {/* Violation List */}
            <div className="lg:col-span-2">
              <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-6">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Violation Queue
                    <span className="ml-2 text-sm font-normal text-slate-600">
                      ({filteredViolations.length} violations)
                    </span>
                  </h2>
                </div>

                <div className="max-h-[800px] overflow-y-auto p-6">
                  {filteredViolations.length === 0 ? (
                    <div className="py-12 text-center">
                      <FiCheckCircle className="mx-auto h-12 w-12 text-slate-300" />
                      <p className="mt-4 text-sm text-slate-600">No violations found</p>
                      <p className="mt-1 text-xs text-slate-500">Adjust filters or run a compliance scan</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredViolations.map((violation) => (
                        <div key={violation.id} className="relative">
                          {violation.status === 'pending' && (
                            <input
                              type="checkbox"
                              checked={selectedViolations.has(violation.id)}
                              onChange={() => toggleSelection(violation.id)}
                              className="absolute left-3 top-3 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                          )}
                          <div className={violation.status === 'pending' ? 'pl-8' : ''}>
                            <ViolationCard
                              violation={violation}
                              onSelect={setSelectedViolation}
                              selected={selectedViolation?.id === violation.id}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Detail Panel */}
            <div className="lg:col-span-1">
              {selectedViolation ? (
                <div className="sticky top-8 rounded-lg border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-200 p-6">
                    <h2 className="text-lg font-semibold text-slate-900">Violation Details</h2>
                  </div>

                  <div className="p-6">
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500">Violation ID</p>
                        <p className="mt-1 text-sm font-mono text-slate-900">{selectedViolation.id}</p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-500">Type</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">{selectedViolation.type}</p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-500">Policy Reference</p>
                        <p className="mt-1 text-sm text-slate-700">{selectedViolation.policyReference}</p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-500">Evidence</p>
                        <div className="mt-2 rounded-lg bg-slate-50 p-3">
                          {selectedViolation.category === 'financial' && 'transaction_id' in selectedViolation.details && (
                            <div className="space-y-1 text-sm">
                              <p><span className="font-medium">Transaction:</span> {selectedViolation.details.transaction_id}</p>
                              <p><span className="font-medium">Amount:</span> ${selectedViolation.details.amount.toLocaleString()}</p>
                            </div>
                          )}
                          {selectedViolation.category === 'hr' && 'employee_id' in selectedViolation.details && (
                            <div className="space-y-1 text-sm">
                              <p><span className="font-medium">Employee:</span> {selectedViolation.details.employee_id}</p>
                              <p><span className="font-medium">Department:</span> {selectedViolation.details.department}</p>
                            </div>
                          )}
                          {selectedViolation.category === 'data_privacy' && 'data_type' in selectedViolation.details && (
                            <div className="space-y-1 text-sm">
                              <p><span className="font-medium">Data Type:</span> {selectedViolation.details.data_type}</p>
                              <p><span className="font-medium">Records:</span> {selectedViolation.details.affected_records.toLocaleString()}</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-500">Detected</p>
                        <p className="mt-1 text-sm text-slate-700">
                          {new Date(selectedViolation.timestamp).toLocaleString()}
                        </p>
                      </div>

                      {selectedViolation.reviewedBy && (
                        <>
                          <div>
                            <p className="text-xs font-medium text-slate-500">Reviewed By</p>
                            <p className="mt-1 text-sm text-slate-700">{selectedViolation.reviewedBy}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-slate-500">Decision</p>
                            <p className="mt-1 text-sm font-semibold text-slate-900 capitalize">
                              {selectedViolation.decision}
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    {selectedViolation.status === 'pending' && (
                      <div className="mt-6 space-y-2">
                        <button
                          onClick={() => {
                            setActionType('confirm')
                            setShowConfirmModal(true)
                          }}
                          disabled={processing}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-700 disabled:bg-slate-300"
                        >
                          <FiCheck className="h-4 w-4" />
                          Confirm Violation
                        </button>
                        <button
                          onClick={() => {
                            setActionType('dismiss')
                            setShowConfirmModal(true)
                          }}
                          disabled={processing}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:bg-slate-300"
                        >
                          <FiX className="h-4 w-4" />
                          Dismiss Violation
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="sticky top-8 rounded-lg border border-slate-200 bg-white p-12 text-center shadow-sm">
                  <FiAlertTriangle className="mx-auto h-12 w-12 text-slate-300" />
                  <p className="mt-4 text-sm text-slate-600">Select a violation to view details</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">
              {actionType === 'confirm' ? 'Confirm Violation' : 'Dismiss Violation'}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {actionType === 'confirm'
                ? 'This will notify the compliance team and create an audit log entry. Continue?'
                : 'This will dismiss the violation and create an audit log entry. Continue?'}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => {
                  setShowConfirmModal(false)
                  setActionType(null)
                }}
                disabled={processing}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={() => handleAction(actionType)}
                disabled={processing}
                className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors disabled:bg-slate-300 ${
                  actionType === 'confirm'
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-slate-600 hover:bg-slate-700'
                }`}
              >
                {processing ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

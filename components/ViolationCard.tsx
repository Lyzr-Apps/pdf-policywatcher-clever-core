'use client'

import { Violation } from '@/lib/types'
import { FiAlertCircle, FiAlertTriangle, FiInfo } from 'react-icons/fi'

interface ViolationCardProps {
  violation: Violation
  onSelect?: (violation: Violation) => void
  selected?: boolean
}

export default function ViolationCard({ violation, onSelect, selected }: ViolationCardProps) {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical':
        return 'bg-red-100 text-red-800 border-red-300'
      case 'High':
        return 'bg-orange-100 text-orange-800 border-orange-300'
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300'
      case 'Low':
        return 'bg-blue-100 text-blue-800 border-blue-300'
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300'
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'Critical':
      case 'High':
        return <FiAlertCircle className="h-4 w-4" />
      case 'Medium':
        return <FiAlertTriangle className="h-4 w-4" />
      default:
        return <FiInfo className="h-4 w-4" />
    }
  }

  const getCategoryBadge = (category: string) => {
    const badges = {
      financial: 'bg-green-100 text-green-800',
      hr: 'bg-purple-100 text-purple-800',
      data_privacy: 'bg-indigo-100 text-indigo-800',
    }
    return badges[category as keyof typeof badges] || 'bg-slate-100 text-slate-800'
  }

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-red-100 text-red-800',
      dismissed: 'bg-slate-100 text-slate-800',
    }
    return badges[status as keyof typeof badges] || 'bg-slate-100 text-slate-800'
  }

  return (
    <div
      onClick={() => onSelect?.(violation)}
      className={`cursor-pointer rounded-lg border bg-white p-4 transition-all hover:shadow-md ${
        selected ? 'border-blue-500 ring-2 ring-blue-200' : 'border-slate-200'
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getSeverityColor(violation.severity)}`}>
              {getSeverityIcon(violation.severity)}
              {violation.severity}
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getCategoryBadge(violation.category)}`}>
              {violation.category.replace('_', ' ').toUpperCase()}
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadge(violation.status)}`}>
              {violation.status.toUpperCase()}
            </span>
          </div>
          <h3 className="mt-2 font-semibold text-slate-900">{violation.type}</h3>
          <p className="mt-1 text-sm text-slate-600">{violation.policyReference}</p>

          <div className="mt-3 space-y-1 text-sm text-slate-700">
            {violation.category === 'financial' && 'transaction_id' in violation.details && (
              <p>Transaction: {violation.details.transaction_id} - ${violation.details.amount.toLocaleString()}</p>
            )}
            {violation.category === 'hr' && 'employee_id' in violation.details && (
              <p>Employee: {violation.details.employee_id} - {violation.details.department}</p>
            )}
            {violation.category === 'data_privacy' && 'affected_records' in violation.details && (
              <p>Data Type: {violation.details.data_type} - {violation.details.affected_records} records affected</p>
            )}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <span>{new Date(violation.timestamp).toLocaleString()}</span>
        {violation.reviewedBy && (
          <>
            <span>•</span>
            <span>Reviewed by {violation.reviewedBy}</span>
          </>
        )}
      </div>
    </div>
  )
}

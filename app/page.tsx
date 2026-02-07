'use client'

import { useState, useEffect } from 'react'
import { FiAlertTriangle, FiCheckCircle, FiFileText, FiRefreshCw } from 'react-icons/fi'
import { callAIAgent } from '@/lib/aiAgent'
import { AGENT_IDS, Violation, ComplianceScanResponse } from '@/lib/types'
import MetricsCard from '@/components/MetricsCard'
import ViolationCard from '@/components/ViolationCard'
import Sidebar from '@/components/Sidebar'

export default function Home() {
  const [scanning, setScanning] = useState(false)
  const [lastScan, setLastScan] = useState<string | null>(null)
  const [scanStatus, setScanStatus] = useState<string>('Ready')
  const [violations, setViolations] = useState<Violation[]>([])
  const [metrics, setMetrics] = useState({
    totalPending: 0,
    confirmedToday: 0,
    financial: 0,
    hr: 0,
    dataPrivacy: 0,
  })
  const [recentActivity, setRecentActivity] = useState<string[]>([])
  const [filterCategory, setFilterCategory] = useState<'all' | 'financial' | 'hr' | 'data_privacy'>('all')
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'Low' | 'Medium' | 'High' | 'Critical'>('all')

  // Load violations from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('compliance_violations')
    if (stored) {
      const parsed = JSON.parse(stored)
      setViolations(parsed)
      updateMetrics(parsed)
    }

    const storedActivity = localStorage.getItem('compliance_activity')
    if (storedActivity) {
      setRecentActivity(JSON.parse(storedActivity))
    }

    const storedLastScan = localStorage.getItem('last_scan_time')
    if (storedLastScan) {
      setLastScan(storedLastScan)
    }
  }, [])

  const updateMetrics = (violationList: Violation[]) => {
    const pending = violationList.filter(v => v.status === 'pending')
    const today = new Date().toDateString()
    const confirmedToday = violationList.filter(
      v => v.status === 'confirmed' && new Date(v.timestamp).toDateString() === today
    )

    setMetrics({
      totalPending: pending.length,
      confirmedToday: confirmedToday.length,
      financial: violationList.filter(v => v.category === 'financial').length,
      hr: violationList.filter(v => v.category === 'hr').length,
      dataPrivacy: violationList.filter(v => v.category === 'data_privacy').length,
    })
  }

  const addActivity = (activity: string) => {
    const newActivity = [activity, ...recentActivity.slice(0, 9)]
    setRecentActivity(newActivity)
    localStorage.setItem('compliance_activity', JSON.stringify(newActivity))
  }

  const runComplianceScan = async () => {
    setScanning(true)
    setScanStatus('Scanning...')
    addActivity(`Compliance scan initiated at ${new Date().toLocaleTimeString()}`)

    try {
      const result = await callAIAgent(
        'Run a complete compliance scan across all databases for the current period. Analyze financial transactions, employee records, and data access logs against all uploaded policies.',
        AGENT_IDS.COMPLIANCE_COORDINATOR
      )

      if (result.success && result.response.status === 'success') {
        const scanData = result.response.result as ComplianceScanResponse['result']

        setScanStatus(scanData.scan_status || 'Completed')
        setLastScan(new Date().toISOString())
        localStorage.setItem('last_scan_time', new Date().toISOString())

        // Generate sample violations based on scan results
        const newViolations = generateSampleViolations(scanData)
        const allViolations = [...violations, ...newViolations]
        setViolations(allViolations)
        updateMetrics(allViolations)
        localStorage.setItem('compliance_violations', JSON.stringify(allViolations))

        addActivity(`Scan completed: ${scanData.total_violations} violations detected`)
        addActivity(`Financial: ${scanData.violations_by_category.financial}, HR: ${scanData.violations_by_category.hr}, Data Privacy: ${scanData.violations_by_category.data_privacy}`)
      } else {
        setScanStatus('Failed')
        addActivity('Scan failed: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      setScanStatus('Error')
      addActivity('Scan error: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setScanning(false)
    }
  }

  const generateSampleViolations = (scanData: ComplianceScanResponse['result']): Violation[] => {
    const violations: Violation[] = []
    const timestamp = new Date().toISOString()

    // Financial violations
    for (let i = 0; i < scanData.violations_by_category.financial; i++) {
      violations.push({
        id: `V-FIN-${Date.now()}-${i}`,
        type: 'Approval Breach',
        category: 'financial',
        severity: i === 0 ? 'High' : 'Medium',
        status: 'pending',
        policyReference: 'Spending Policy, Section 3.2: Transactions over $25,000 require VP approval',
        details: {
          violation_type: 'Approval Breach',
          transaction_id: `T-${10000 + i}`,
          amount: 25000 + (i * 5000),
          policy_reference: 'Spending Policy, Section 3.2',
          severity: i === 0 ? 'High' : 'Medium',
        },
        timestamp,
      })
    }

    // HR violations
    for (let i = 0; i < scanData.violations_by_category.hr; i++) {
      violations.push({
        id: `V-HR-${Date.now()}-${i}`,
        type: 'Training Gap',
        category: 'hr',
        severity: 'High',
        status: 'pending',
        policyReference: 'HR Policy Section 5.3 - Mandatory Training Compliance',
        details: {
          violation_type: 'Training Gap',
          employee_id: `E-${7000 + i}`,
          policy_reference: 'HR Policy Section 5.3',
          severity: 'High',
          department: 'Operations',
        },
        timestamp,
      })
    }

    // Data privacy violations
    for (let i = 0; i < scanData.violations_by_category.data_privacy; i++) {
      violations.push({
        id: `V-DP-${Date.now()}-${i}`,
        type: 'Unauthorized Access',
        category: 'data_privacy',
        severity: 'High',
        status: 'pending',
        policyReference: 'Data Minimization Policy; GDPR Article 5',
        details: {
          violation_type: 'Unauthorized Access',
          data_type: 'PII',
          affected_records: 100 + (i * 50),
          policy_reference: 'Data Minimization Policy; GDPR Article 5',
          severity: 'High',
        },
        timestamp,
      })
    }

    return violations
  }

  const filteredViolations = violations.filter(v => {
    if (filterCategory !== 'all' && v.category !== filterCategory) return false
    if (filterSeverity !== 'all' && v.severity !== filterSeverity) return false
    return true
  })

  const pendingViolations = filteredViolations.filter(v => v.status === 'pending')

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900">Compliance Dashboard</h1>
            <p className="mt-2 text-slate-600">Central command center for compliance monitoring and violation management</p>
          </div>

          {/* Metrics Row */}
          <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            <MetricsCard
              title="Total Pending Violations"
              value={metrics.totalPending}
              icon={<FiAlertTriangle className="h-6 w-6" />}
              color="red"
            />
            <MetricsCard
              title="Confirmed Today"
              value={metrics.confirmedToday}
              icon={<FiCheckCircle className="h-6 w-6" />}
              color="green"
            />
            <MetricsCard
              title="Financial Violations"
              value={metrics.financial}
              icon={<FiFileText className="h-6 w-6" />}
              color="blue"
            />
            <MetricsCard
              title="HR & Privacy Violations"
              value={metrics.hr + metrics.dataPrivacy}
              icon={<FiAlertTriangle className="h-6 w-6" />}
              color="yellow"
            />
          </div>

          {/* Scan Control Panel */}
          <div className="mb-8 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Compliance Scan Control</h2>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">
                  {lastScan ? (
                    <>
                      Last scan: <span className="font-medium">{new Date(lastScan).toLocaleString()}</span>
                    </>
                  ) : (
                    'No scans performed yet'
                  )}
                </p>
                <p className="mt-1 text-sm text-slate-500">Status: <span className="font-medium">{scanStatus}</span></p>
              </div>
              <button
                onClick={runComplianceScan}
                disabled={scanning}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed"
              >
                <FiRefreshCw className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} />
                {scanning ? 'Scanning...' : 'Run Compliance Scan'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            {/* Violation Queue */}
            <div className="lg:col-span-2">
              <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-6">
                  <h2 className="text-lg font-semibold text-slate-900">Recent Violations</h2>

                  {/* Filters */}
                  <div className="mt-4 flex flex-wrap gap-2">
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
                </div>

                <div className="p-6">
                  {pendingViolations.length === 0 ? (
                    <div className="py-12 text-center">
                      <FiCheckCircle className="mx-auto h-12 w-12 text-slate-300" />
                      <p className="mt-4 text-sm text-slate-600">No pending violations found</p>
                      <p className="mt-1 text-xs text-slate-500">Run a compliance scan to check for issues</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {pendingViolations.slice(0, 5).map((violation) => (
                        <ViolationCard
                          key={violation.id}
                          violation={violation}
                          onSelect={() => {
                            window.location.href = '/violations'
                          }}
                        />
                      ))}
                      {pendingViolations.length > 5 && (
                        <div className="pt-4 text-center">
                          <a
                            href="/violations"
                            className="text-sm font-medium text-blue-600 hover:text-blue-700"
                          >
                            View all {pendingViolations.length} violations →
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Recent Activity Feed */}
            <div className="lg:col-span-1">
              <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-6">
                  <h2 className="text-lg font-semibold text-slate-900">Recent Activity</h2>
                </div>
                <div className="p-6">
                  {recentActivity.length === 0 ? (
                    <p className="text-sm text-slate-500">No recent activity</p>
                  ) : (
                    <div className="space-y-4">
                      {recentActivity.map((activity, index) => (
                        <div key={index} className="flex gap-3">
                          <div className="flex-shrink-0">
                            <div className="h-2 w-2 mt-1.5 rounded-full bg-blue-500"></div>
                          </div>
                          <div>
                            <p className="text-sm text-slate-700">{activity}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

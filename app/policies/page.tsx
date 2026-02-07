'use client'

import { useState, useEffect } from 'react'
import { FiUpload, FiFileText, FiCheckCircle, FiAlertCircle, FiX } from 'react-icons/fi'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import { AGENT_IDS, RAG_CONFIG, Policy, PolicyIngestionResponse } from '@/lib/types'
import Sidebar from '@/components/Sidebar'

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>([])
  const [uploading, setUploading] = useState(false)
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<string>('')

  useEffect(() => {
    const stored = localStorage.getItem('compliance_policies')
    if (stored) {
      setPolicies(JSON.parse(stored))
    }
  }, [])

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(Array.from(e.dataTransfer.files))
    }
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(Array.from(e.target.files))
    }
  }

  const handleFiles = async (files: File[]) => {
    setUploading(true)
    setUploadStatus('Uploading files...')

    try {
      // Upload files first
      const uploadResult = await uploadFiles(files)

      if (!uploadResult.success) {
        setUploadStatus('Upload failed: ' + uploadResult.error)
        setUploading(false)
        return
      }

      setUploadStatus('Processing policies...')

      // Process each uploaded file with Policy Ingestion Agent
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const assetId = uploadResult.asset_ids[i]

        const result = await callAIAgent(
          `Extract compliance rules from the uploaded ${file.name} policy document including spending limits, approval thresholds, and regulatory requirements.`,
          AGENT_IDS.POLICY_INGESTION,
          { assets: [assetId] }
        )

        if (result.success && result.response.status === 'success') {
          const data = result.response.result as PolicyIngestionResponse['result']

          const newPolicy: Policy = {
            id: `POL-${Date.now()}-${i}`,
            name: file.name,
            type: data.policy_type || 'General',
            uploadDate: new Date().toISOString(),
            extractionStatus: 'completed',
            ruleCount: data.rule_count || data.extracted_rules.length,
            extractedRules: data.extracted_rules,
            thresholds: data.thresholds,
          }

          setPolicies(prev => {
            const updated = [newPolicy, ...prev]
            localStorage.setItem('compliance_policies', JSON.stringify(updated))
            return updated
          })

          // Log activity
          const activity = JSON.parse(localStorage.getItem('compliance_activity') || '[]')
          activity.unshift(`Policy uploaded: ${file.name} - ${data.rule_count} rules extracted`)
          localStorage.setItem('compliance_activity', JSON.stringify(activity.slice(0, 10)))
        } else {
          const failedPolicy: Policy = {
            id: `POL-${Date.now()}-${i}`,
            name: file.name,
            type: 'Unknown',
            uploadDate: new Date().toISOString(),
            extractionStatus: 'failed',
            ruleCount: 0,
            extractedRules: [],
          }

          setPolicies(prev => {
            const updated = [failedPolicy, ...prev]
            localStorage.setItem('compliance_policies', JSON.stringify(updated))
            return updated
          })
        }
      }

      setUploadStatus(`Successfully processed ${files.length} policy document(s)`)
      setTimeout(() => setUploadStatus(''), 3000)
    } catch (error) {
      setUploadStatus('Error: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setUploading(false)
    }
  }

  const deletePolicy = (policyId: string) => {
    const updated = policies.filter(p => p.id !== policyId)
    setPolicies(updated)
    localStorage.setItem('compliance_policies', JSON.stringify(updated))
    if (selectedPolicy?.id === policyId) {
      setSelectedPolicy(null)
    }
  }

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900">Policy Management</h1>
            <p className="mt-2 text-slate-600">Upload and manage compliance policy documents</p>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Upload Zone */}
            <div>
              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-semibold text-slate-900">Upload Policy Documents</h2>

                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  className={`relative rounded-lg border-2 border-dashed p-12 text-center transition-colors ${
                    dragActive ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-slate-50'
                  }`}
                >
                  <FiUpload className="mx-auto h-12 w-12 text-slate-400" />
                  <p className="mt-4 text-sm font-medium text-slate-700">
                    Drag and drop policy files here
                  </p>
                  <p className="mt-1 text-xs text-slate-500">or click to browse</p>

                  <input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.txt"
                    onChange={handleFileInput}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    disabled={uploading}
                  />
                </div>

                {uploadStatus && (
                  <div className={`mt-4 rounded-lg p-3 text-sm ${
                    uploadStatus.includes('Error') || uploadStatus.includes('failed')
                      ? 'bg-red-50 text-red-700'
                      : uploadStatus.includes('Successfully')
                      ? 'bg-green-50 text-green-700'
                      : 'bg-blue-50 text-blue-700'
                  }`}>
                    {uploadStatus}
                  </div>
                )}

                <div className="mt-6 rounded-lg bg-slate-50 p-4">
                  <h3 className="text-sm font-semibold text-slate-900">Supported Formats</h3>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600">
                    <li>• PDF documents (.pdf)</li>
                    <li>• Word documents (.doc, .docx)</li>
                    <li>• Text files (.txt)</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Policy Library */}
            <div>
              <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-6">
                  <h2 className="text-lg font-semibold text-slate-900">Policy Library</h2>
                  <p className="mt-1 text-sm text-slate-600">{policies.length} policies uploaded</p>
                </div>

                <div className="max-h-[600px] overflow-y-auto p-6">
                  {policies.length === 0 ? (
                    <div className="py-12 text-center">
                      <FiFileText className="mx-auto h-12 w-12 text-slate-300" />
                      <p className="mt-4 text-sm text-slate-600">No policies uploaded yet</p>
                      <p className="mt-1 text-xs text-slate-500">Upload documents to get started</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {policies.map((policy) => (
                        <div
                          key={policy.id}
                          onClick={() => setSelectedPolicy(policy)}
                          className={`cursor-pointer rounded-lg border p-4 transition-all hover:shadow-md ${
                            selectedPolicy?.id === policy.id
                              ? 'border-blue-500 ring-2 ring-blue-200'
                              : 'border-slate-200'
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <FiFileText className="h-4 w-4 text-slate-400" />
                                <h3 className="font-semibold text-slate-900">{policy.name}</h3>
                              </div>
                              <div className="mt-2 flex items-center gap-3 text-xs text-slate-600">
                                <span className="rounded-full bg-slate-100 px-2 py-1">
                                  {policy.type}
                                </span>
                                <span>{policy.ruleCount} rules</span>
                                <span>{new Date(policy.uploadDate).toLocaleDateString()}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {policy.extractionStatus === 'completed' ? (
                                <FiCheckCircle className="h-5 w-5 text-green-500" />
                              ) : policy.extractionStatus === 'failed' ? (
                                <FiAlertCircle className="h-5 w-5 text-red-500" />
                              ) : (
                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600"></div>
                              )}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  deletePolicy(policy.id)
                                }}
                                className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <FiX className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Policy Preview Panel */}
          {selectedPolicy && (
            <div className="mt-8 rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">Policy Details: {selectedPolicy.name}</h2>
                  <button
                    onClick={() => setSelectedPolicy(null)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <FiX className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="p-6">
                <div className="mb-6 grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Policy Type</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{selectedPolicy.type}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Rules Extracted</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{selectedPolicy.ruleCount}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Upload Date</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {new Date(selectedPolicy.uploadDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {selectedPolicy.thresholds && Object.keys(selectedPolicy.thresholds).length > 0 && (
                  <div className="mb-6">
                    <h3 className="mb-3 text-sm font-semibold text-slate-900">Thresholds</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(selectedPolicy.thresholds).map(([key, value]) => (
                        <div key={key} className="rounded-lg bg-slate-50 p-3">
                          <p className="text-xs font-medium text-slate-500">
                            {key.replace(/_/g, ' ').toUpperCase()}
                          </p>
                          <p className="mt-1 text-sm font-semibold text-slate-900">{value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">Extracted Rules</h3>
                  {selectedPolicy.extractedRules.length === 0 ? (
                    <p className="text-sm text-slate-500">No rules extracted</p>
                  ) : (
                    <ul className="space-y-2">
                      {selectedPolicy.extractedRules.map((rule, index) => (
                        <li key={index} className="flex gap-3 text-sm text-slate-700">
                          <span className="font-semibold text-slate-500">{index + 1}.</span>
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

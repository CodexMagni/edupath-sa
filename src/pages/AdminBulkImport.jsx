import { useState, useEffect, useRef } from 'react'
import {
  Upload, FileText, CheckCircle, AlertCircle, XCircle, Download,
  ArrowRight, ArrowLeft, RefreshCw, Table as TableIcon, FileSpreadsheet
} from 'lucide-react'
import * as XLSX from 'xlsx'
import { useNavigate } from 'react-router-dom'
import { useAdmin } from '../context/AdminContext'
import { getImportTemplate, getCSVTemplate, validateImportData, checkDuplicates, processBulkImport, exportFailedRows } from '../lib/bulkImportApi'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import { useI18n } from '../context/I18nContext'

export default function AdminBulkImport() {
  const { tr } = useI18n()
  const navigate = useNavigate()
  const { is_admin } = useAdmin()
  
  const [step, setStep] = useState(1) // 1=Upload, 2=Column Mapping, 3=Preview, 4=Confirm, 5=Complete
  const [file, setFile] = useState(null)
  const [rawData, setRawData] = useState([])
  const [mappedData, setMappedData] = useState([])
  const [columnMapping, setColumnMapping] = useState({})
  const [validationResult, setValidationResult] = useState(null)
  const [duplicateCheck, setDuplicateCheck] = useState(null)
  const [importReport, setImportReport] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [selectedRows, setSelectedRows] = useState([])
  const [showDuplicateModal, setShowDuplicateModal] = useState(false)
  const [duplicatesToResolve, setDuplicatesToResolve] = useState([])
  const fileInputRef = useRef(null)

  const expectedColumns = [
    'institution_name', 'institution_type', 'official_website', 'province', 'city',
    'campus_name', 'course_name', 'qualification_type', 'faculty', 'department',
    'course_category', 'description', 'duration_years', 'study_mode', 'minimum_aps',
    'mathematics_requirement', 'mathematics_literacy_requirement', 'english_requirement',
    'other_subject_requirements', 'course_url', 'application_url', 'prospectus_url',
    'academic_year', 'application_opening_date', 'application_closing_date',
    'application_status', 'verification_status', 'last_verified_at'
  ]

  // STEP 1: Handle file upload
  async function handleFileUpload(e) {
    const uploadedFile = e.target.files?.[0]
    if (!uploadedFile) return

    if (uploadedFile.size > 10 * 1024 * 1024) {
      toast.error('Choose an Excel or CSV file smaller than 10 MB.')
      e.target.value = ''
      return
    }

    setFile(uploadedFile)
    
    try {
      const arrayBuffer = await uploadedFile.arrayBuffer()
      const workbook = XLSX.read(arrayBuffer)
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
      const data = XLSX.utils.sheet_to_json(firstSheet, { header: 1 })
      
      // Get headers and data rows
      const headers = data[0]?.map(h => h?.toString().toLowerCase().trim())
      if (!headers?.length) throw new Error('The selected file does not contain a header row.')
      if (data.length > 5001) throw new Error('Import files may contain no more than 5,000 course rows.')
      const rows = data.slice(1).map(row => {
        const obj = {}
        headers.forEach((header, index) => {
          obj[header] = row[index]?.toString().trim()
        })
        return obj
      })

      setRawData(rows)
      setStep(2)
      
      // Auto-detect column mapping
      const mapping = {}
      const normalizeHeader = value => value.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
      expectedColumns.forEach(expected => {
        const found = headers.find(header => normalizeHeader(header) === normalizeHeader(expected))
        if (found) mapping[expected] = found
      })
      setColumnMapping(mapping)
      
    } catch (error) {
      toast.error('Failed to read file: ' + error.message)
    }
  }

  // STEP 2: Map columns
  function handleColumnChange(expected, actual) {
    setColumnMapping(prev => ({ ...prev, [expected]: actual }))
  }

  function handleColumnMappingComplete() {
    // Map the raw data using the column mapping
    const mapped = rawData.map(row => {
      const mappedRow = {}
      expectedColumns.forEach(col => {
        mappedRow[col] = row[columnMapping[col]] || ''
      })
      return mappedRow
    })
    
    setMappedData(mapped)
    setStep(3)
    
    // Run validation
    runValidation(mapped)
  }

  // STEP 3: Validation
  function runValidation(data) {
    const result = validateImportData(data)
    setValidationResult(result)
    return result
  }

  function handleProceed() {
    // Only proceed with valid rows
    const validRows = validationResult.validatedRows.filter(row => row.isValid)
    setMappedData(validRows)
    setStep(4)
  }

  // STEP 4: Duplicate detection
  async function handleCheckDuplicates() {
    setShowDuplicateModal(true)
    try {
      const result = await checkDuplicates(mappedData)
      setDuplicateCheck(result)

      const rowsWithDuplicates = mappedData.filter(row => row.institution_duplicate || row.course_duplicate)
      rowsWithDuplicates.forEach(row => {
        row.update_institution = false
        row.update_course = false
      })
      setDuplicatesToResolve(rowsWithDuplicates)
    } catch (error) {
      toast.error(error.message || 'Could not check for duplicate records')
      setDuplicateCheck(null)
    } finally {
      setShowDuplicateModal(false)
    }
  }

  function handleUpdateDuplicate(row, type) {
    const key = type === 'institution' ? 'update_institution' : 'update_course'
    setDuplicatesToResolve(current => current.map(item =>
      item === row ? { ...item, [key]: !item[key] } : item
    ))
    setMappedData(current => current.map(item =>
      item.rowNumber === row.rowNumber ? { ...item, [key]: !item[key] } : item
    ))
  }

  // STEP 5: Import
  async function handleImport() {
    setIsProcessing(true)
    
    try {
      const report = await processBulkImport(mappedData, file?.name || 'Bulk Import')
      setImportReport(report)
      setStep(5)
      toast.success(`Imported ${report.successful} records successfully`)
    } catch (error) {
      toast.error('Import failed: ' + error.message)
    } finally {
      setIsProcessing(false)
    }
  }

  // STEP 6: Download template
  function downloadTemplate() {
    const template = getImportTemplate()
    
    const workbook = XLSX.utils.book_new()
    const worksheet = XLSX.utils.json_to_sheet(template)
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Template')
    
    XLSX.writeFile(workbook, 'edupath-course-import-template.xlsx')
    toast.success('Template downloaded')
  }

  function downloadCSVTemplate() {
    const csv = getCSVTemplate()
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'edupath-course-import-template.csv'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('CSV template downloaded')
  }

  // Helper to export failed rows
  function exportFailed() {
    if (!validationResult) return
    
    const failed = validationResult.validatedRows.filter(row => !row.isValid)
    const csv = exportFailedRows(failed)
    
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'import-failed-rows.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  // Statistics
  const totalRows = rawData.length
  const validRows = validationResult?.validatedRows.filter(r => r.isValid).length || 0
  const invalidRows = validationResult?.validatedRows.filter(r => !r.isValid).length || 0
  const warnings = validationResult?.validatedRows.filter(r => r.warnings && r.warnings.length > 0).length || 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">{tr('bulk_import')}</h2>
          <p className="page-sub">Import courses from Excel or CSV files</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={downloadTemplate}
            className="btn-secondary flex items-center gap-2"
          >
            <FileSpreadsheet size={18} />
            Download Excel Template
          </button>
          <button
            onClick={downloadCSVTemplate}
            className="btn-secondary flex items-center gap-2"
          >
            <FileText size={18} />
            Download CSV Template
          </button>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-center gap-2">
        {[1, 2, 3, 4, 5].map(s => (
          <div key={s} className="flex items-center">
            <div className={`
              flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium
              ${step >= s ? 'bg-ink text-white' : 'bg-stone-200 text-stone-600'}
            `}>
              {s}
            </div>
            {s < 5 && <div className={`w-8 h-0.5 ${step > s ? 'bg-ink' : 'bg-stone-200'}`} />}
          </div>
        ))}
      </div>

      {/* STEP 1: Upload File */}
      {step === 1 && (
        <div className="bg-white rounded-xl border border-stone-200 p-8 text-center">
          <div
            className="border-2 border-dashed p-12 rounded-xl hover:border-ink hover:bg-stone-50 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              handleFileUpload({ target: { files: e.dataTransfer.files } })
            }}
          >
            <Upload size={48} className="mx-auto mb-4 text-stone-400" />
            <p className="text-lg font-semibold text-stone-900 mb-2">
              Drag & drop Excel or CSV file here
            </p>
            <p className="text-stone-500 mb-6">
              or click to browse (max 10MB)
            </p>
            <div className="flex items-center justify-center gap-4 text-xs text-stone-400">
              <span>Supported formats: .xlsx, .xls, .csv</span>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>
      )}

      {/* STEP 2: Column Mapping */}
      {step === 2 && (
        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
          <div className="p-6 border-b border-stone-200">
            <h3 className="font-semibold text-sm uppercase tracking-widest mb-4">
              Map CSV Columns to Expected Fields
            </h3>
            <p className="text-sm text-stone-500 mb-4">
              Match the columns in your file to the expected fields. Empty cells will be treated as null.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-stone-50 border-b border-stone-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Expected Field</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Your Column</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Sample Values</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {expectedColumns.map((col, idx) => {
                  const sample = rawData.slice(0, 3).map(r => r[columnMapping[col]] || 'N/A').join(', ')
                  const actualColumn = expectedColumns[idx]
                  
                  return (
                    <tr key={col} className="hover:bg-stone-50">
                      <td className="px-6 py-3 text-sm">
                        <span className="font-medium">{col.replace(/_/g, ' ')}</span>
                      </td>
                      <td className="px-6 py-3">
                        <select
                          value={columnMapping[col] || ''}
                          onChange={(e) => handleColumnChange(col, e.target.value)}
                          className="input text-sm"
                        >
                          <option value="">-- Select --</option>
                          {rawData.length > 0 && Object.keys(rawData[0]).map(header => (
                            <option key={header} value={header}>{header}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-3 text-sm text-stone-500">
                        {sample}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="p-6 border-t border-stone-200 flex justify-end">
            <button
              onClick={handleColumnMappingComplete}
              className="btn-primary flex items-center gap-2"
            >
              Continue <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Preview */}
      {step === 3 && (
        <div className="space-y-6">
          {/* Validation Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-stone-200 p-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-stone-500 mb-2">
                Total Rows
              </p>
              <p className="font-serif text-3xl">{totalRows}</p>
            </div>
            <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 mb-2">
                Valid Rows
              </p>
              <p className="font-serif text-3xl text-emerald-700">{validRows}</p>
            </div>
            <div className="bg-red-50 rounded-xl border border-red-200 p-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-red-700 mb-2">
                Invalid Rows
              </p>
              <p className="font-serif text-3xl text-red-700">{invalidRows}</p>
            </div>
          </div>

          {/* Validation Details */}
          {validationResult && validationResult.errors.length > 0 && (
            <div className="bg-red-50 rounded-xl border border-red-200 p-6">
              <div className="flex items-center gap-3 mb-4">
                <AlertCircle className="text-red-600" size={20} />
                <h3 className="font-semibold text-red-900">Validation Errors</h3>
              </div>
              <div className="max-h-60 overflow-y-auto space-y-2 mb-4">
                {validationResult.errors.slice(0, 20).map((error, idx) => (
                  <p key={idx} className="text-sm text-red-700">{error}</p>
                ))}
                {validationResult.errors.length > 20 && (
                  <p className="text-sm text-red-500">+{validationResult.errors.length - 20} more errors</p>
                )}
              </div>
              <button
                onClick={exportFailed}
                className="btn-secondary text-xs flex items-center gap-2"
              >
                <Download size={14} /> Export Failed Rows
              </button>
            </div>
          )}

          {/* Warnings */}
          {warnings > 0 && (
            <div className="bg-amber-50 rounded-xl border border-amber-200 p-6">
              <div className="flex items-center gap-3 mb-4">
                <AlertCircle className="text-amber-600" size={20} />
                <h3 className="font-semibold text-amber-900">Warnings</h3>
              </div>
              <p className="text-sm text-amber-700">
                {warnings} rows have warnings (e.g., unknown provinces or categories). These rows will still be imported but may need review.
              </p>
            </div>
          )}

          {/* Preview Table */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-6 border-b border-stone-200 flex items-center justify-between">
              <h3 className="font-semibold text-sm uppercase tracking-widest">Preview ({validRows} valid rows)</h3>
              <div className="text-sm text-stone-500">
                Showing first 10 rows
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-stone-50 border-b border-stone-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Institution</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Course</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Qualification</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">APS</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Province</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {validationResult?.validatedRows
                    .filter(row => row.isValid)
                    .slice(0, 10)
                    .map((row, idx) => (
                      <tr key={idx} className="hover:bg-stone-50">
                        <td className="px-6 py-3 text-sm">{row.institution_name || '-'}</td>
                        <td className="px-6 py-3 text-sm">{row.course_name || '-'}</td>
                        <td className="px-6 py-3 text-sm">{row.qualification_type || '-'}</td>
                        <td className="px-6 py-3 text-sm">{row.minimum_aps || '-'}</td>
                        <td className="px-6 py-3 text-sm">{row.province || '-'}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setStep(2)}
              className="btn-secondary flex items-center gap-2"
            >
              <ArrowLeft size={18} /> Back
            </button>
            <button
              onClick={handleProceed}
              className="btn-primary flex items-center gap-2"
            >
              Review Duplicates <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Confirm */}
      {step === 4 && (
        <div className="space-y-6">
          {/* Import Summary */}
          <div className="bg-white rounded-xl border border-stone-200 p-6">
            <h3 className="font-semibold text-sm uppercase tracking-widest mb-4">
              Import Summary
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-4 bg-stone-50 rounded-lg">
                <p className="font-serif text-3xl text-ink">{mappedData.length}</p>
                <p className="text-xs text-stone-500 uppercase tracking-widest mt-1">Courses to Import</p>
              </div>
              <div className="text-center p-4 bg-emerald-50 rounded-lg">
                <p className="font-serif text-3xl text-emerald-700">Pending</p>
                <p className="text-xs text-emerald-600 uppercase tracking-widest mt-1">New Institutions</p>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="font-serif text-3xl text-blue-700">Pending</p>
                <p className="text-xs text-blue-600 uppercase tracking-widest mt-1">New Courses</p>
              </div>
              <div className="text-center p-4 bg-amber-50 rounded-lg">
                <p className="font-serif text-3xl text-amber-700">
                  {duplicateCheck?.duplicates?.length || 0}
                </p>
                <p className="text-xs text-amber-600 uppercase tracking-widest mt-1">Duplicates Found</p>
              </div>
            </div>

            {duplicateCheck?.duplicates?.length > 0 && (
              <div className="bg-amber-50 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-3 mb-3">
                  <AlertCircle className="text-amber-600" size={20} />
                  <h4 className="font-semibold text-amber-900">Duplicate Records Found</h4>
                </div>
                <p className="text-sm text-amber-700 mb-3">
                  Some institutions or courses in your import already exist in the database. You can choose to update them or skip them.
                </p>
                <div className="space-y-2">
                  {duplicatesToResolve.slice(0, 5).map((row, idx) => (
                    <div key={idx} className="flex items-center justify-between text-sm p-2 bg-white rounded">
                      <span>{row.institution_name} - {row.course_name}</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleUpdateDuplicate(row, 'institution')}
                          className={`text-xs px-2 py-1 rounded ${row.update_institution ? 'bg-blue-100 text-blue-700' : 'bg-stone-100 text-stone-500'}`}
                        >
                          Update Institution
                        </button>
                        <button
                          onClick={() => handleUpdateDuplicate(row, 'course')}
                          className={`text-xs px-2 py-1 rounded ${row.update_course ? 'bg-blue-100 text-blue-700' : 'bg-stone-100 text-stone-500'}`}
                        >
                          Update Course
                        </button>
                      </div>
                    </div>
                  ))}
                  {duplicatesToResolve.length > 5 && (
                    <p className="text-xs text-amber-500">
                      +{duplicatesToResolve.length - 5} more duplicates
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="bg-stone-50 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="text-stone-400 flex-shrink-0 mt-0.5" size={16} />
                <div className="text-xs text-stone-600">
                  <p className="font-semibold mb-1">Important:</p>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Verified records will NOT be overwritten with unverified data</li>
                    <li>Batch processing ensures data integrity</li>
                    <li>You can review failed rows after import</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setStep(3)}
              className="btn-secondary flex items-center gap-2"
            >
              <ArrowLeft size={18} /> Back
            </button>
            <button
              onClick={handleImport}
              disabled={isProcessing}
              className="btn-primary flex items-center gap-2"
            >
              {isProcessing ? (
                <>
                  <Spinner size="sm" /> Processing...
                </>
              ) : (
                <>
                  <CheckCircle size={18} /> Import Records
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: Complete */}
      {step === 5 && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-stone-200 p-8 text-center">
            <CheckCircle size={64} className="mx-auto mb-4 text-emerald-500" />
            <h3 className="font-serif text-3xl text-stone-900 mb-2">Import Complete!</h3>
            <p className="text-stone-500 mb-8">
              Your bulk import has been processed successfully
            </p>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
              <div className="p-4 bg-emerald-50 rounded-lg">
                <p className="font-serif text-3xl text-emerald-700">{importReport?.successful || 0}</p>
                <p className="text-xs text-emerald-600 uppercase tracking-widest mt-1">Successful</p>
              </div>
              <div className="p-4 bg-red-50 rounded-lg">
                <p className="font-serif text-3xl text-red-700">{importReport?.failed || 0}</p>
                <p className="text-xs text-red-600 uppercase tracking-widest mt-1">Failed</p>
              </div>
              <div className="p-4 bg-stone-50 rounded-lg">
                <p className="font-serif text-3xl text-stone-700">{importReport?.skipped || 0}</p>
                <p className="text-xs text-stone-600 uppercase tracking-widest mt-1">Skipped</p>
              </div>
              <div className="p-4 bg-amber-50 rounded-lg">
                <p className="font-serif text-3xl text-amber-700">{importReport?.duplicates || 0}</p>
                <p className="text-xs text-amber-600 uppercase tracking-widest mt-1">Duplicates</p>
              </div>
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="font-serif text-3xl text-blue-700">{importReport?.total || 0}</p>
                <p className="text-xs text-blue-600 uppercase tracking-widest mt-1">Total</p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => setStep(1)}
                className="btn-primary flex items-center gap-2"
              >
                <RefreshCw size={18} /> Import Another File
              </button>
              <button
                onClick={() => navigate('/admin/courses')}
                className="btn-secondary flex items-center gap-2"
              >
                View Imported Courses <ArrowRight size={18} />
              </button>
            </div>
          </div>

          {/* Download Failed Rows */}
          {importReport?.failed > 0 && (
            <div className="bg-white rounded-xl border border-stone-200 p-6">
              <div className="flex items-center justify-between">
                <div className="text-sm text-stone-600">
                  {importReport.failed} records failed to import
                </div>
                <button
                  onClick={exportFailed}
                  className="btn-secondary text-xs flex items-center gap-2"
                >
                  <Download size={14} /> Download Failed Rows
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

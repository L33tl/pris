import { useState, useEffect } from 'react'
import { Search, Filter, Download, Share2, Calendar, User } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Badge } from '@/components/ui/Badge'
import RecordCard from '@/components/records/RecordCard'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { formatDate } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import toast from 'react-hot-toast'

interface MedicalRecord {
  id: string
  title: string
  record_type: 'diagnosis' | 'lab_result' | 'prescription' | 'imaging' | 'visit_note'
  created_at: string
  doctor_id: string
  doctor_name: string
  is_shared: boolean
  attachments?: string[]
}

export default function MyRecords() {
  const { user } = useAuthStore()
  const [records, setRecords] = useState<MedicalRecord[]>([])
  const [filteredRecords, setFilteredRecords] = useState<MedicalRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [recordTypeFilter, setRecordTypeFilter] = useState<string>('all')
  const [dateRange, setDateRange] = useState<string>('all')

  useEffect(() => {
    fetchRecords()
  }, [])

  useEffect(() => {
    filterRecords()
  }, [records, searchTerm, recordTypeFilter, dateRange])

  const fetchRecords = async () => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from('medical_records')
        .select(`
          *,
          doctor:profiles!doctor_id(full_name)
        `)
        .eq('patient_id', user?.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      const formattedRecords = data.map(record => ({
        id: record.id,
        title: record.title,
        record_type: record.record_type,
        created_at: record.created_at,
        doctor_id: record.doctor_id,
        doctor_name: record.doctor?.full_name || 'Unknown Doctor',
        is_shared: record.is_shared,
        attachments: record.attachments
      }))

      setRecords(formattedRecords)
      setFilteredRecords(formattedRecords)
    } catch (error: any) {
      console.error('Error fetching records:', error)
      toast.error('Failed to load records')
    } finally {
      setIsLoading(false)
    }
  }

  const filterRecords = () => {
    let filtered = [...records]

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(record =>
        record.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.doctor_name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Record type filter
    if (recordTypeFilter !== 'all') {
      filtered = filtered.filter(record => record.record_type === recordTypeFilter)
    }

    // Date range filter (simplified)
    if (dateRange !== 'all') {
      const now = new Date()
      const cutoff = new Date()
      
      switch (dateRange) {
        case 'week':
          cutoff.setDate(now.getDate() - 7)
          break
        case 'month':
          cutoff.setMonth(now.getMonth() - 1)
          break
        case 'year':
          cutoff.setFullYear(now.getFullYear() - 1)
          break
      }

      filtered = filtered.filter(record => new Date(record.created_at) >= cutoff)
    }

    setFilteredRecords(filtered)
  }

  const handleViewRecord = (recordId: string) => {
    // Navigate to record detail (to be implemented)
    console.log('View record:', recordId)
    toast.success('Opening record details')
  }

  const handleShareRecord = (recordId: string) => {
    // Navigate to share page (to be implemented)
    console.log('Share record:', recordId)
    toast.success('Redirecting to share page')
  }

  const handleDownloadRecord = async (recordId: string) => {
    try {
      // Log download access
      await supabase
        .from('access_log')
        .insert({
          record_id: recordId,
          action: 'download',
          accessed_by: user?.id
        })

      // In a real app, this would generate and download a PDF
      toast.success('PDF download started (demo)')
      
      // Simulate PDF generation with jsPDF
      console.log('Generating PDF for record:', recordId)
    } catch (error) {
      console.error('Error downloading record:', error)
      toast.error('Failed to download record')
    }
  }

  const recordTypeOptions = [
    { value: 'all', label: 'All Types' },
    { value: 'diagnosis', label: 'Diagnosis' },
    { value: 'lab_result', label: 'Lab Results' },
    { value: 'prescription', label: 'Prescriptions' },
    { value: 'imaging', label: 'Imaging' },
    { value: 'visit_note', label: 'Visit Notes' }
  ]

  const dateRangeOptions = [
    { value: 'all', label: 'All Time' },
    { value: 'week', label: 'Last Week' },
    { value: 'month', label: 'Last Month' },
    { value: 'year', label: 'Last Year' }
  ]

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Medical Records</h1>
          <p className="text-muted-foreground">
            View and manage your medical records
          </p>
        </div>
        <Button>
          <Share2 className="mr-2 h-4 w-4" />
          Share Multiple Records
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>
            Search and filter your medical records
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search records or doctors..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            
            <Select
              value={recordTypeFilter}
              onValueChange={setRecordTypeFilter}
              options={recordTypeOptions}
              placeholder="Record Type"
            />
            
            <Select
              value={dateRange}
              onValueChange={setDateRange}
              options={dateRangeOptions}
              placeholder="Date Range"
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {filteredRecords.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">No records found</h3>
              <p className="text-muted-foreground text-center mt-2">
                {records.length === 0 
                  ? "You don't have any medical records yet."
                  : "No records match your search criteria."}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredRecords.map(record => (
            <RecordCard
              key={record.id}
              record={record}
              onView={handleViewRecord}
              onShare={handleShareRecord}
              onDownload={handleDownloadRecord}
              showDoctorName={true}
            />
          ))
        )}
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <div>
          Showing {filteredRecords.length} of {records.length} records
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}

// Helper component for empty state
function FileText(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" x2="8" y1="13" y2="13" />
      <line x1="16" x2="8" y1="17" y2="17" />
      <line x1="10" x2="8" y1="9" y2="9" />
    </svg>
  )
}
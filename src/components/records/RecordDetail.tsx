import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { supabase } from '@/lib/supabase'
import { formatDate, getRecordTypeColor } from '@/lib/utils'
import { Download, FileText, User, Calendar, AlertCircle } from 'lucide-react'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import toast from 'react-hot-toast'

interface RecordDetailData {
  id: string
  title: string
  record_type: 'diagnosis' | 'lab_result' | 'prescription' | 'imaging' | 'visit_note'
  content: any
  created_at: string
  updated_at: string
  patient_id: string
  doctor_id: string
  doctor_name: string
  patient_name: string
  attachments: string[]
  is_shared: boolean
}

export default function RecordDetail() {
  const { id } = useParams<{ id: string }>()
  const [record, setRecord] = useState<RecordDetailData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchRecord()
  }, [id])

  const fetchRecord = async () => {
    if (!id) return

    try {
      const { data, error } = await supabase
        .from('medical_records')
        .select(`
          *,
          doctor:profiles!doctor_id(full_name),
          patient:profiles!patient_id(full_name)
        `)
        .eq('id', id)
        .single()

      if (error) throw error

      setRecord({
        ...data,
        doctor_name: data.doctor?.full_name || 'Unknown Doctor',
        patient_name: data.patient?.full_name || 'Unknown Patient'
      })

      // Log view access
      await supabase
        .from('access_log')
        .insert({
          record_id: id,
          action: 'view',
          accessed_by: (await supabase.auth.getUser()).data.user?.id
        })
    } catch (error: any) {
      console.error('Error fetching record:', error)
      toast.error('Failed to load record')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDownload = async () => {
    if (!record) return

    try {
      // Log download access
      await supabase
        .from('access_log')
        .insert({
          record_id: record.id,
          action: 'download',
          accessed_by: (await supabase.auth.getUser()).data.user?.id
        })

      toast.success('PDF download started (demo)')
      // In a real app, this would generate and download a PDF
    } catch (error) {
      console.error('Error downloading record:', error)
      toast.error('Failed to download record')
    }
  }

  const renderContent = () => {
    if (!record) return null

    switch (record.record_type) {
      case 'diagnosis':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">ICD-10 Code</p>
                <p className="text-lg">{record.content.icd10 || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Severity</p>
                <Badge className="mt-1">{record.content.severity || 'N/A'}</Badge>
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Description</p>
              <p className="mt-1">{record.content.description}</p>
            </div>
            {record.content.notes && (
              <div>
                <p className="text-sm font-medium text-gray-500">Notes</p>
                <p className="mt-1">{record.content.notes}</p>
              </div>
            )}
          </div>
        )

      case 'lab_result':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Test Name</p>
                <p className="text-lg">{record.content.test_name}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Collection Date</p>
                <p className="text-lg">{record.content.collected}</p>
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500 mb-2">Results</p>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Biomarker</th>
                      <th className="text-left p-2">Value</th>
                      <th className="text-left p-2">Reference Range</th>
                      <th className="text-left p-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {record.content.results?.map((result: any, index: number) => (
                      <tr key={index} className="border-b hover:bg-gray-50">
                        <td className="p-2">{result.biomarker}</td>
                        <td className="p-2 font-medium">{result.value} {result.unit}</td>
                        <td className="p-2">{result.reference_range}</td>
                        <td className="p-2">
                          <Badge className={result.status === 'normal' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                            {result.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {record.content.interpretation && (
              <div>
                <p className="text-sm font-medium text-gray-500">Interpretation</p>
                <p className="mt-1">{record.content.interpretation}</p>
              </div>
            )}
          </div>
        )

      case 'prescription':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Medication</p>
                <p className="text-lg">{record.content.medication}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Dosage</p>
                <p className="text-lg">{record.content.dosage}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Frequency</p>
                <p className="text-lg">{record.content.frequency}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Duration</p>
                <p className="text-lg">{record.content.duration}</p>
              </div>
            </div>
            {record.content.instructions && (
              <div>
                <p className="text-sm font-medium text-gray-500">Instructions</p>
                <p className="mt-1">{record.content.instructions}</p>
              </div>
            )}
          </div>
        )

      case 'visit_note':
        return (
          <div className="space-y-4">
            {record.content.chief_complaint && (
              <div>
                <p className="text-sm font-medium text-gray-500">Chief Complaint</p>
                <p className="mt-1">{record.content.chief_complaint}</p>
              </div>
            )}
            {record.content.history && (
              <div>
                <p className="text-sm font-medium text-gray-500">History</p>
                <p className="mt-1">{record.content.history}</p>
              </div>
            )}
            {record.content.assessment && (
              <div>
                <p className="text-sm font-medium text-gray-500">Assessment</p>
                <p className="mt-1">{record.content.assessment}</p>
              </div>
            )}
            {record.content.plan && (
              <div>
                <p className="text-sm font-medium text-gray-500">Plan</p>
                <p className="mt-1">{record.content.plan}</p>
              </div>
            )}
          </div>
        )

      default:
        return (
          <div>
            <p className="text-gray-500">No content available</p>
          </div>
        )
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!record) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold">Record not found</h3>
        <p className="text-gray-500">The requested medical record could not be found.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{record.title}</h1>
          <div className="flex items-center gap-4 mt-2">
            <Badge className={getRecordTypeColor(record.record_type)}>
              {record.record_type.replace('_', ' ')}
            </Badge>
            <span className="flex items-center gap-1 text-sm text-gray-500">
              <Calendar className="h-4 w-4" />
              {formatDate(record.created_at)}
            </span>
            <span className="flex items-center gap-1 text-sm text-gray-500">
              <User className="h-4 w-4" />
              Dr. {record.doctor_name}
            </span>
          </div>
        </div>
        <Button onClick={handleDownload}>
          <Download className="mr-2 h-4 w-4" />
          Download PDF
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Record Details</CardTitle>
          <CardDescription>
            Complete information for this medical record
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {renderContent()}

          {record.attachments && record.attachments.length > 0 && (
            <div>
              <p className="text-sm font-medium text-gray-500 mb-2">Attachments</p>
              <div className="space-y-2">
                {record.attachments.map((attachment, index) => (
                  <div key={index} className="flex items-center gap-2 p-2 border rounded">
                    <FileText className="h-4 w-4" />
                    <span className="text-sm">{attachment}</span>
                    <Button size="sm" variant="ghost" className="ml-auto">
                      Download
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium">Record ID</p>
                <p className="text-gray-500">{record.id}</p>
              </div>
              <div>
                <p className="font-medium">Last Updated</p>
                <p className="text-gray-500">{formatDate(record.updated_at)}</p>
              </div>
              <div>
                <p className="font-medium">Sharing Status</p>
                <Badge variant={record.is_shared ? 'default' : 'outline'}>
                  {record.is_shared ? 'Shared' : 'Private'}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
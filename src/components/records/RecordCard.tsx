import { FileText, Download, Share2, Eye, Calendar, User } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { formatDate, getRecordTypeColor } from '@/lib/utils'
import { supabase } from '@/lib/supabase'

interface RecordCardProps {
  record: {
    id: string
    title: string
    record_type: 'diagnosis' | 'lab_result' | 'prescription' | 'imaging' | 'visit_note'
    created_at: string
    doctor_id: string
    doctor_name?: string
    patient_name?: string
    is_shared: boolean
    attachments?: string[]
  }
  onView?: (id: string) => void
  onShare?: (id: string) => void
  onDownload?: (id: string) => void
  showPatientName?: boolean
  showDoctorName?: boolean
}

export default function RecordCard({ 
  record, 
  onView, 
  onShare, 
  onDownload,
  showPatientName = false,
  showDoctorName = true 
}: RecordCardProps) {
  const handleView = () => {
    // Log access to access_log
    supabase
      .from('access_log')
      .insert({
        record_id: record.id,
        action: 'view',
        accessed_by: (supabase.auth.getUser() as any)?.id
      })
      .then(({ error }) => {
        if (error) console.error('Error logging view:', error)
      })
    
    if (onView) onView(record.id)
  }

  const handleDownload = () => {
    // Log download to access_log
    supabase
      .from('access_log')
      .insert({
        record_id: record.id,
        action: 'download',
        accessed_by: (supabase.auth.getUser() as any)?.id
      })
      .then(({ error }) => {
        if (error) console.error('Error logging download:', error)
      })
    
    if (onDownload) onDownload(record.id)
  }

  const handleShare = () => {
    if (onShare) onShare(record.id)
  }

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              {record.title}
            </CardTitle>
            <CardDescription className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {formatDate(record.created_at)}
              </span>
              {showDoctorName && record.doctor_name && (
                <span className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  Dr. {record.doctor_name}
                </span>
              )}
              {showPatientName && record.patient_name && (
                <span className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {record.patient_name}
                </span>
              )}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge className={getRecordTypeColor(record.record_type)}>
              {record.record_type.replace('_', ' ')}
            </Badge>
            {record.is_shared && (
              <Badge variant="outline" className="border-primary text-primary">
                Shared
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pb-3">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {record.attachments && record.attachments.length > 0 ? (
              <span>{record.attachments.length} attachment(s)</span>
            ) : (
              <span>No attachments</span>
            )}
          </div>
        </div>
      </CardContent>
      
      <CardFooter className="pt-0 flex justify-between">
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={handleView}>
            <Eye className="h-4 w-4 mr-1" />
            View
          </Button>
          <Button size="sm" variant="outline" onClick={handleDownload}>
            <Download className="h-4 w-4 mr-1" />
            Download
          </Button>
        </div>
        <Button size="sm" variant="ghost" onClick={handleShare}>
          <Share2 className="h-4 w-4 mr-1" />
          Share
        </Button>
      </CardFooter>
    </Card>
  )
}
import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { formatDate, formatDateTime, getRecordTypeColor, getStatusColor } from '@/lib/utils'
import { 
  User, Calendar, FileText, Activity, Phone, Mail, MapPin, 
  Clock, Stethoscope, Download, MessageSquare, PlusCircle 
} from 'lucide-react'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import toast from 'react-hot-toast'
import RecordCard from '@/components/records/RecordCard'

interface PatientProfile {
  id: string
  full_name: string
  role: string
  phone: string
  birth_date: string
  avatar_url: string
  institution_id: string
}

interface MedicalRecord {
  id: string
  title: string
  record_type: 'diagnosis' | 'lab_result' | 'prescription' | 'imaging' | 'visit_note'
  created_at: string
  doctor_id: string
  doctor_name: string
  is_shared: boolean
  shared_with: string[]
  content: any
}

interface Appointment {
  id: string
  scheduled_at: string
  duration_minutes: number
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed'
  reason: string
  notes: string
}

export default function PatientDetail() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuthStore()
  const [patient, setPatient] = useState<PatientProfile | null>(null)
  const [records, setRecords] = useState<MedicalRecord[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('records')

  useEffect(() => {
    if (id) {
      fetchPatientData()
    }
  }, [id])

  const fetchPatientData = async () => {
    setIsLoading(true)
    try {
      // Fetch patient profile
      const { data: patientData, error: patientError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single()

      if (patientError) throw patientError
      setPatient(patientData)

      // Fetch patient's medical records (both created by this doctor and shared)
      const { data: recordsData, error: recordsError } = await supabase
        .from('medical_records')
        .select(`
          *,
          doctor:profiles!doctor_id(full_name)
        `)
        .or(`patient_id.eq.${id},shared_with.cs.{${id}}`)
        .order('created_at', { ascending: false })

      if (recordsError) throw recordsError

      const formattedRecords = recordsData.map(record => ({
        ...record,
        doctor_name: record.doctor?.full_name || 'Unknown Doctor',
      }))
      setRecords(formattedRecords)

      // Fetch appointments with this patient
      const { data: appointmentsData, error: appointmentsError } = await supabase
        .from('appointments')
        .select('*')
        .eq('patient_id', id)
        .eq('doctor_id', user?.id)
        .order('scheduled_at', { ascending: false })

      if (appointmentsError) throw appointmentsError
      setAppointments(appointmentsData || [])

    } catch (error: any) {
      console.error('Error fetching patient data:', error)
      toast.error('Failed to load patient data')
    } finally {
      setIsLoading(false)
    }
  }

  const calculateAge = (birthDate: string) => {
    const today = new Date()
    const birth = new Date(birthDate)
    let age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--
    }
    
    return age
  }

  const handleCreateRecord = () => {
    // Navigate to new record form with this patient pre-selected
    window.location.href = `/doctor/records/new?patientId=${id}`
  }

  const handleBookAppointment = () => {
    // Navigate to appointments with this patient pre-selected
    window.location.href = `/doctor/appointments?patientId=${id}`
  }

  const handleSendMessage = () => {
    // Navigate to messages with this patient pre-selected
    window.location.href = `/doctor/messages?recipientId=${id}`
  }

  const handleViewRecord = (recordId: string) => {
    // Navigate to record detail
    window.location.href = `/doctor/records/${recordId}`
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

      toast.success('PDF download started (demo)')
    } catch (error) {
      console.error('Error downloading record:', error)
      toast.error('Failed to download record')
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="text-center py-12">
        <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold">Patient not found</h3>
        <p className="text-gray-500">The requested patient could not be found.</p>
      </div>
    )
  }

  const patientAge = patient.birth_date ? calculateAge(patient.birth_date) : null

  return (
    <div className="space-y-6">
      {/* Patient header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
            {patient.avatar_url ? (
              <img 
                src={patient.avatar_url} 
                alt={patient.full_name}
                className="h-16 w-16 rounded-full"
              />
            ) : (
              <User className="h-8 w-8 text-primary" />
            )}
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{patient.full_name}</h1>
            <div className="flex items-center gap-4 mt-1">
              <span className="flex items-center gap-1 text-gray-600">
                <User className="h-4 w-4" />
                Patient
              </span>
              {patientAge && (
                <span className="flex items-center gap-1 text-gray-600">
                  <Activity className="h-4 w-4" />
                  {patientAge} years old
                </span>
              )}
              {patient.phone && (
                <span className="flex items-center gap-1 text-gray-600">
                  <Phone className="h-4 w-4" />
                  {patient.phone}
                </span>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={handleCreateRecord}>
            <PlusCircle className="mr-2 h-4 w-4" />
            New Record
          </Button>
          <Button variant="outline" onClick={handleBookAppointment}>
            <Calendar className="mr-2 h-4 w-4" />
            Book Appointment
          </Button>
          <Button variant="outline" onClick={handleSendMessage}>
            <MessageSquare className="mr-2 h-4 w-4" />
            Message
          </Button>
        </div>
      </div>

      {/* Patient info cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <User className="h-4 w-4" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-sm text-gray-500">Full Name</p>
              <p className="font-medium">{patient.full_name}</p>
            </div>
            {patient.birth_date && (
              <div>
                <p className="text-sm text-gray-500">Date of Birth</p>
                <p className="font-medium">
                  {formatDate(patient.birth_date)} ({patientAge} years)
                </p>
              </div>
            )}
            {patient.phone && (
              <div>
                <p className="text-sm text-gray-500">Phone</p>
                <p className="font-medium">{patient.phone}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Stethoscope className="h-4 w-4" />
              Medical Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-sm text-gray-500">Total Records</p>
              <p className="text-2xl font-bold">{records.length}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Upcoming Appointments</p>
              <p className="text-2xl font-bold">
                {appointments.filter(a => a.status === 'confirmed' && new Date(a.scheduled_at) > new Date()).length}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Last Visit</p>
              <p className="font-medium">
                {appointments.length > 0 
                  ? formatDate(appointments[0].scheduled_at)
                  : 'No visits yet'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-start" size="sm" onClick={handleCreateRecord}>
              <FileText className="mr-2 h-4 w-4" />
              Create Diagnosis
            </Button>
            <Button className="w-full justify-start" size="sm" variant="outline" onClick={handleBookAppointment}>
              <Calendar className="mr-2 h-4 w-4" />
              Schedule Follow-up
            </Button>
            <Button className="w-full justify-start" size="sm" variant="outline" onClick={handleSendMessage}>
              <MessageSquare className="mr-2 h-4 w-4" />
              Send Message
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for records and appointments */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="records">
            <FileText className="mr-2 h-4 w-4" />
            Medical Records ({records.length})
          </TabsTrigger>
          <TabsTrigger value="appointments">
            <Calendar className="mr-2 h-4 w-4" />
            Appointments ({appointments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="records" className="space-y-4">
          {records.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <FileText className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold">No medical records</h3>
                <p className="text-gray-500 text-center mt-2">
                  This patient doesn't have any medical records yet.
                </p>
                <Button className="mt-4" onClick={handleCreateRecord}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Create First Record
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {records.map(record => (
                <RecordCard
                  key={record.id}
                  record={{
                    ...record,
                    patient_name: patient.full_name,
                  }}
                  onView={handleViewRecord}
                  onDownload={handleDownloadRecord}
                  showPatientName={false}
                  showDoctorName={true}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="appointments" className="space-y-4">
          {appointments.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Calendar className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold">No appointments</h3>
                <p className="text-gray-500 text-center mt-2">
                  This patient doesn't have any appointments scheduled.
                </p>
                <Button className="mt-4" onClick={handleBookAppointment}>
                  <Calendar className="mr-2 h-4 w-4" />
                  Schedule First Appointment
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Appointment History</CardTitle>
                <CardDescription>
                  All appointments with this patient
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {appointments.map(appointment => (
                      <TableRow key={appointment.id}>
                        <TableCell>
                          <div className="font-medium">
                            {formatDateTime(appointment.scheduled_at)}
                          </div>
                        </TableCell>
                        <TableCell>{appointment.reason}</TableCell>
                        <TableCell>{appointment.duration_minutes} min</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(appointment.status)}>
                            {appointment.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate">
                          {appointment.notes || '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
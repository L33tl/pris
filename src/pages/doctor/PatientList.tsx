import { useState, useEffect } from 'react'
import { Search, User, Calendar, FileText, MessageSquare } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { formatDate } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'

interface Patient {
  id: string
  full_name: string
  birth_date: string
  phone: string
  avatar_url: string
  last_appointment: string | null
  record_count: number
  unread_messages: number
}

export default function PatientList() {
  const { user } = useAuthStore()
  const [patients, setPatients] = useState<Patient[]>([])
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchPatients()
  }, [])

  useEffect(() => {
    filterPatients()
  }, [patients, searchTerm])

  const fetchPatients = async () => {
    setIsLoading(true)
    try {
      // Get patients who have records with this doctor OR have shared records
      const { data: recordsData, error: recordsError } = await supabase
        .from('medical_records')
        .select('patient_id')
        .or(`doctor_id.eq.${user?.id},shared_with.cs.{${user?.id}}`)

      if (recordsError) throw recordsError

      const patientIds = [...new Set(recordsData.map(r => r.patient_id))]

      if (patientIds.length === 0) {
        setPatients([])
        setFilteredPatients([])
        return
      }

      // Get patient profiles
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('id', patientIds)
        .eq('role', 'patient')

      if (profilesError) throw profilesError

      // Get additional stats for each patient
      const patientsWithStats = await Promise.all(
        (profilesData || []).map(async (profile) => {
          // Get record count
          const { count: recordCount } = await supabase
            .from('medical_records')
            .select('*', { count: 'exact', head: true })
            .eq('patient_id', profile.id)
            .or(`doctor_id.eq.${user?.id},shared_with.cs.{${user?.id}}`)

          // Get last appointment
          const { data: lastAppointment } = await supabase
            .from('appointments')
            .select('scheduled_at')
            .eq('patient_id', profile.id)
            .eq('doctor_id', user?.id)
            .order('scheduled_at', { ascending: false })
            .limit(1)

          // Get unread messages
          const { count: unreadMessages } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('receiver_id', user?.id)
            .eq('sender_id', profile.id)
            .eq('is_read', false)

          return {
            id: profile.id,
            full_name: profile.full_name,
            birth_date: profile.birth_date,
            phone: profile.phone || 'N/A',
            avatar_url: profile.avatar_url || '',
            last_appointment: lastAppointment?.[0]?.scheduled_at || null,
            record_count: recordCount || 0,
            unread_messages: unreadMessages || 0
          }
        })
      )

      setPatients(patientsWithStats)
      setFilteredPatients(patientsWithStats)
    } catch (error: any) {
      console.error('Error fetching patients:', error)
      toast.error('Failed to load patients')
    } finally {
      setIsLoading(false)
    }
  }

  const filterPatients = () => {
    if (!searchTerm.trim()) {
      setFilteredPatients(patients)
      return
    }

    const filtered = patients.filter(patient =>
      patient.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.phone.includes(searchTerm)
    )
    setFilteredPatients(filtered)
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
          <h1 className="text-3xl font-bold tracking-tight">My Patients</h1>
          <p className="text-muted-foreground">
            View and manage your patients' medical records
          </p>
        </div>
        <div className="relative w-full sm:w-auto">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search patients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 w-full sm:w-[300px]"
          />
        </div>
      </div>

      {filteredPatients.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <User className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">No patients found</h3>
            <p className="text-muted-foreground text-center mt-2">
              {patients.length === 0
                ? "You don't have any patients yet. Patients will appear here once you create records for them or they share records with you."
                : "No patients match your search criteria."}
            </p>
            <Button className="mt-4">
              <FileText className="mr-2 h-4 w-4" />
              Create First Record
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPatients.map(patient => (
            <Card key={patient.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                      {patient.avatar_url ? (
                        <img
                          src={patient.avatar_url}
                          alt={patient.full_name}
                          className="h-12 w-12 rounded-full"
                        />
                      ) : (
                        <User className="h-6 w-6 text-primary" />
                      )}
                    </div>
                    <div>
                      <CardTitle className="text-lg">{patient.full_name}</CardTitle>
                      <CardDescription>
                        {patient.birth_date 
                          ? `${calculateAge(patient.birth_date)} years old`
                          : 'Age not specified'}
                      </CardDescription>
                    </div>
                  </div>
                  {patient.unread_messages > 0 && (
                    <Badge variant="destructive" className="h-6">
                      {patient.unread_messages}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pb-3">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Phone:</span>
                    <span className="font-medium">{patient.phone}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Medical Records:</span>
                    <Badge variant="outline">{patient.record_count}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Last Visit:</span>
                    <span className="font-medium">
                      {patient.last_appointment
                        ? formatDate(patient.last_appointment)
                        : 'Never'}
                    </span>
                  </div>
                </div>
              </CardContent>
              <CardContent className="pt-0">
                <div className="flex gap-2">
                  <Button asChild variant="outline" className="flex-1">
                    <Link to={`/doctor/patients/${patient.id}`}>
                      <FileText className="mr-2 h-4 w-4" />
                      Records
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="flex-1">
                    <Link to={`/doctor/records/new?patient=${patient.id}`}>
                      <FileText className="mr-2 h-4 w-4" />
                      Add
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="flex-1">
                    <Link to={`/doctor/messages?patient=${patient.id}`}>
                      <MessageSquare className="mr-2 h-4 w-4" />
                      Message
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <div>
          Showing {filteredPatients.length} of {patients.length} patients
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
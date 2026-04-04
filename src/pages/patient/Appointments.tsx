import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import { Badge } from '@/components/ui/Badge'
import { Calendar, Clock, User, Plus } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { formatDate, formatTime } from '@/lib/utils'
import AppointmentCard from '@/components/appointments/AppointmentCard'
import BookingForm from '@/components/appointments/BookingForm'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/Dialog'

interface Appointment {
  id: string
  patient_id: string
  doctor_id: string
  doctor_name: string
  doctor_specialization: string
  scheduled_at: string
  duration_minutes: number
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  reason: string
  notes?: string
  institution_name: string
}

export default function PatientAppointments() {
  const { user } = useAuthStore()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('upcoming')
  const [showBookingDialog, setShowBookingDialog] = useState(false)

  const fetchAppointments = async () => {
    if (!user) return

    try {
      setIsLoading(true)
      
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          doctor:profiles!appointments_doctor_id_fkey(full_name, specialization),
          institution:institutions!appointments_institution_id_fkey(name)
        `)
        .eq('patient_id', user.id)
        .order('scheduled_at', { ascending: true })

      if (error) throw error

      const formattedAppointments = (data || []).map(apt => ({
        id: apt.id,
        patient_id: apt.patient_id,
        doctor_id: apt.doctor_id,
        doctor_name: apt.doctor?.full_name || 'Unknown Doctor',
        doctor_specialization: apt.doctor?.specialization || 'General',
        scheduled_at: apt.scheduled_at,
        duration_minutes: apt.duration_minutes,
        status: apt.status,
        reason: apt.reason,
        notes: apt.notes,
        institution_name: apt.institution?.name || 'Unknown Institution'
      }))

      setAppointments(formattedAppointments)
    } catch (error) {
      console.error('Error fetching appointments:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchAppointments()
  }, [user])

  const filteredAppointments = appointments.filter(apt => {
    const now = new Date()
    const appointmentDate = new Date(apt.scheduled_at)
    
    switch (activeTab) {
      case 'upcoming':
        return appointmentDate > now && apt.status !== 'cancelled'
      case 'past':
        return appointmentDate <= now || apt.status === 'completed'
      case 'cancelled':
        return apt.status === 'cancelled'
      default:
        return true
    }
  })

  const handleAppointmentBooked = () => {
    setShowBookingDialog(false)
    fetchAppointments()
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'success'
      case 'pending': return 'warning'
      case 'completed': return 'default'
      case 'cancelled': return 'destructive'
      default: return 'default'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Appointments</h1>
          <p className="text-muted-foreground">
            Manage your medical appointments and schedule new ones
          </p>
        </div>
        
        <Dialog open={showBookingDialog} onOpenChange={setShowBookingDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Book Appointment
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Book New Appointment</DialogTitle>
            </DialogHeader>
            <BookingForm onSuccess={handleAppointmentBooked} />
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-3 w-full max-w-md">
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>
        
        <TabsContent value={activeTab} className="space-y-4">
          {isLoading ? (
            <Card>
              <CardContent className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="mt-2 text-muted-foreground">Loading appointments...</p>
                </div>
              </CardContent>
            </Card>
          ) : filteredAppointments.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No appointments found</h3>
                <p className="text-muted-foreground text-center max-w-md">
                  {activeTab === 'upcoming' 
                    ? "You don't have any upcoming appointments. Book one to get started."
                    : `You don't have any ${activeTab} appointments.`
                  }
                </p>
                {activeTab === 'upcoming' && (
                  <Button className="mt-4" onClick={() => setShowBookingDialog(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Book Appointment
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredAppointments.map(appointment => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  view="patient"
                  onUpdate={fetchAppointments}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Quick Stats
          </CardTitle>
          <CardDescription>Your appointment overview</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col items-center justify-center p-4 bg-muted/30 rounded-lg">
              <div className="text-2xl font-bold">
                {appointments.filter(a => {
                  const date = new Date(a.scheduled_at)
                  return date > new Date() && a.status !== 'cancelled'
                }).length}
              </div>
              <div className="text-sm text-muted-foreground">Upcoming</div>
            </div>
            <div className="flex flex-col items-center justify-center p-4 bg-muted/30 rounded-lg">
              <div className="text-2xl font-bold">
                {appointments.filter(a => a.status === 'completed').length}
              </div>
              <div className="text-sm text-muted-foreground">Completed</div>
            </div>
            <div className="flex flex-col items-center justify-center p-4 bg-muted/30 rounded-lg">
              <div className="text-2xl font-bold">
                {appointments.filter(a => a.status === 'cancelled').length}
              </div>
              <div className="text-sm text-muted-foreground">Cancelled</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Calendar, Clock, User, Stethoscope, MapPin, MessageSquare } from 'lucide-react'
import { formatDateTime, getStatusColor } from '@/lib/utils'

interface AppointmentCardProps {
  appointment: {
    id: string
    scheduled_at: string
    duration_minutes: number
    status: 'pending' | 'confirmed' | 'cancelled' | 'completed'
    reason: string
    notes?: string
    patient_name?: string
    doctor_name?: string
    institution_name?: string
  }
  onConfirm?: (id: string) => void
  onCancel?: (id: string) => void
  onReschedule?: (id: string) => void
  showPatientName?: boolean
  showDoctorName?: boolean
  showActions?: boolean
}

export default function AppointmentCard({
  appointment,
  onConfirm,
  onCancel,
  onReschedule,
  showPatientName = false,
  showDoctorName = true,
  showActions = true,
}: AppointmentCardProps) {
  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Pending'
      case 'confirmed': return 'Confirmed'
      case 'cancelled': return 'Cancelled'
      case 'completed': return 'Completed'
      default: return status
    }
  }

  const calculateEndTime = () => {
    const start = new Date(appointment.scheduled_at)
    const end = new Date(start.getTime() + appointment.duration_minutes * 60000)
    return end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg">{appointment.reason}</CardTitle>
            <CardDescription className="flex items-center gap-4 flex-wrap">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {formatDateTime(appointment.scheduled_at)}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {new Date(appointment.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {calculateEndTime()}
              </span>
              {showDoctorName && appointment.doctor_name && (
                <span className="flex items-center gap-1">
                  <Stethoscope className="h-3 w-3" />
                  Dr. {appointment.doctor_name}
                </span>
              )}
              {showPatientName && appointment.patient_name && (
                <span className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {appointment.patient_name}
                </span>
              )}
              {appointment.institution_name && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {appointment.institution_name}
                </span>
              )}
            </CardDescription>
          </div>
          <Badge className={getStatusColor(appointment.status)}>
            {getStatusText(appointment.status)}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="pb-3">
        {appointment.notes && (
          <div className="text-sm text-gray-600 dark:text-gray-400">
            <p className="font-medium mb-1">Notes:</p>
            <p>{appointment.notes}</p>
          </div>
        )}
        <div className="mt-3 text-sm">
          <span className="text-gray-500">Duration: </span>
          <span className="font-medium">{appointment.duration_minutes} minutes</span>
        </div>
      </CardContent>
      
      {showActions && (
        <CardFooter className="pt-0 flex justify-between">
          <div className="flex gap-2">
            {appointment.status === 'pending' && onConfirm && (
              <Button size="sm" onClick={() => onConfirm(appointment.id)}>
                Confirm
              </Button>
            )}
            {(appointment.status === 'pending' || appointment.status === 'confirmed') && onCancel && (
              <Button size="sm" variant="outline" onClick={() => onCancel(appointment.id)}>
                Cancel
              </Button>
            )}
            {appointment.status === 'pending' && onReschedule && (
              <Button size="sm" variant="ghost" onClick={() => onReschedule(appointment.id)}>
                Reschedule
              </Button>
            )}
          </div>
          <Button size="sm" variant="ghost">
            <MessageSquare className="h-4 w-4 mr-1" />
            Message
          </Button>
        </CardFooter>
      )}
    </Card>
  )
}
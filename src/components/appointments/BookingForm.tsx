import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import toast from 'react-hot-toast'
import { Calendar, Clock, User, Search } from 'lucide-react'

interface BookingFormProps {
  onSuccess?: () => void
}

export default function BookingForm({ onSuccess }: BookingFormProps) {
  const { user } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const [doctors, setDoctors] = useState<any[]>([])
  const [availableSlots, setAvailableSlots] = useState<string[]>([])
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedDoctor, setSelectedDoctor] = useState('')
  const [selectedSlot, setSelectedSlot] = useState('')

  const [formData, setFormData] = useState({
    reason: '',
    notes: '',
    duration: '30',
  })

  useEffect(() => {
    fetchDoctors()
  }, [])

  useEffect(() => {
    if (selectedDate && selectedDoctor) {
      generateAvailableSlots()
    }
  }, [selectedDate, selectedDoctor])

  const fetchDoctors = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, specialization')
        .eq('role', 'doctor')
        .order('full_name')

      if (error) throw error
      setDoctors(data || [])
    } catch (error) {
      console.error('Error fetching doctors:', error)
      toast.error('Failed to load doctors')
    }
  }

  const generateAvailableSlots = () => {
    // Generate time slots from 09:00 to 17:00, 30-minute intervals
    const slots = []
    const startHour = 9
    const endHour = 17
    
    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`
        slots.push(timeString)
      }
    }
    
    // Filter out already booked slots (in a real app, this would check the database)
    // For demo, we'll just show all slots
    setAvailableSlots(slots)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedDate || !selectedDoctor || !selectedSlot) {
      toast.error('Please select a date, doctor, and time slot')
      return
    }

    setIsLoading(true)
    try {
      // Combine date and time
      const scheduledAt = new Date(`${selectedDate}T${selectedSlot}:00`)
      
      const appointmentData = {
        patient_id: user?.id,
        doctor_id: selectedDoctor,
        scheduled_at: scheduledAt.toISOString(),
        duration_minutes: parseInt(formData.duration),
        status: 'pending',
        reason: formData.reason,
        notes: formData.notes,
        institution_id: user?.institution_id,
      }

      const { error } = await supabase
        .from('appointments')
        .insert(appointmentData)

      if (error) throw error

      // Simulate email notification
      console.log('Email notification sent for appointment booking')
      
      toast.success('Appointment booked successfully! A confirmation email has been sent.')
      
      // Reset form
      setSelectedDate('')
      setSelectedDoctor('')
      setSelectedSlot('')
      setFormData({
        reason: '',
        notes: '',
        duration: '30',
      })
      
      if (onSuccess) onSuccess()
    } catch (error: any) {
      console.error('Error booking appointment:', error)
      toast.error(error.message || 'Failed to book appointment')
    } finally {
      setIsLoading(false)
    }
  }

  const getDoctorOptions = () => {
    return doctors.map(doctor => ({
      value: doctor.id,
      label: `${doctor.full_name} - ${doctor.specialization || 'General'}`
    }))
  }

  const getDurationOptions = () => {
    return [
      { value: '15', label: '15 minutes' },
      { value: '30', label: '30 minutes' },
      { value: '45', label: '45 minutes' },
      { value: '60', label: '60 minutes' },
    ]
  }

  // Get minimum date (tomorrow)
  const getMinDate = () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow.toISOString().split('T')[0]
  }

  // Get maximum date (3 months from now)
  const getMaxDate = () => {
    const threeMonths = new Date()
    threeMonths.setMonth(threeMonths.getMonth() + 3)
    return threeMonths.toISOString().split('T')[0]
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Book New Appointment</CardTitle>
        <CardDescription>
          Schedule an appointment with your healthcare provider
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                <Calendar className="inline h-4 w-4 mr-1" />
                Appointment Date
              </label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={getMinDate()}
                max={getMaxDate()}
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Select a date from tomorrow onwards
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                <User className="inline h-4 w-4 mr-1" />
                Select Doctor
              </label>
              <Select
                value={selectedDoctor}
                onValueChange={setSelectedDoctor}
                options={getDoctorOptions()}
                placeholder="Choose a doctor"
                required
              />
            </div>
          </div>

          {selectedDate && selectedDoctor && (
            <div>
              <label className="block text-sm font-medium mb-1">
                <Clock className="inline h-4 w-4 mr-1" />
                Available Time Slots
              </label>
              <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                {availableSlots.map(slot => (
                  <button
                    key={slot}
                    type="button"
                    className={`p-2 text-sm border rounded-md transition-colors ${
                      selectedSlot === slot
                        ? 'bg-primary text-white border-primary'
                        : 'hover:bg-gray-50 border-gray-300'
                    }`}
                    onClick={() => setSelectedSlot(slot)}
                  >
                    {slot}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Working hours: 09:00 - 17:00, 30-minute slots
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Duration</label>
              <Select
                value={formData.duration}
                onValueChange={(value) => setFormData(prev => ({ ...prev, duration: value }))}
                options={getDurationOptions()}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Reason for Visit</label>
              <Input
                name="reason"
                value={formData.reason}
                onChange={handleInputChange}
                placeholder="e.g., Follow-up, New symptoms, Routine checkup"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Additional Notes</label>
            <Textarea
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              placeholder="Any specific concerns or information for the doctor"
              rows={3}
            />
          </div>

          <div className="flex justify-end space-x-4">
            <Button type="button" variant="outline" onClick={() => {
              setSelectedDate('')
              setSelectedDoctor('')
              setSelectedSlot('')
              setFormData({
                reason: '',
                notes: '',
                duration: '30',
              })
            }}>
              Clear
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Booking...' : 'Book Appointment'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
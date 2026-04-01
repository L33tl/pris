import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import { Calendar, Users, FileText, Clock, AlertCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function DoctorDashboard() {
  const { user } = useAuthStore()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Welcome, Dr. {user?.full_name.split(' ')[0]}!
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Here's your schedule and patient overview for today
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Appointments</CardTitle>
            <Calendar className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              +2 from yesterday
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Patients</CardTitle>
            <Users className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">42</div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Under your care
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Records</CardTitle>
            <FileText className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3</div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Need review
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Next Appointment</CardTitle>
            <Clock className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">10:30 AM</div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              John Patient - Follow-up
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Today's Schedule</CardTitle>
            <CardDescription>
              Your appointments for today
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { time: '09:00 AM', patient: 'Sarah Wilson', type: 'Consultation', status: 'confirmed' },
                { time: '09:30 AM', patient: 'Michael Brown', type: 'Follow-up', status: 'confirmed' },
                { time: '10:30 AM', patient: 'John Patient', type: 'Lab Review', status: 'confirmed' },
                { time: '11:15 AM', patient: 'Emma Davis', type: 'New Patient', status: 'pending' },
                { time: '02:00 PM', patient: 'Robert Johnson', type: 'Prescription', status: 'confirmed' },
              ].map((appt, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {appt.time}
                    </div>
                    <div>
                      <p className="font-medium">{appt.patient}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{appt.type}</p>
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                    appt.status === 'confirmed' 
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                      : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
                  }`}>
                    {appt.status}
                  </div>
                </div>
              ))}
            </div>
            <Button className="w-full mt-4" asChild>
              <Link to="/doctor/appointments">
                View Full Schedule
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Common tasks for doctors
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button className="w-full justify-start" asChild>
              <Link to="/doctor/records/new">
                <FileText className="mr-2 h-4 w-4" />
                Create New Record
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/doctor/patients">
                <Users className="mr-2 h-4 w-4" />
                View Patient List
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/doctor/messages">
                <AlertCircle className="mr-2 h-4 w-4" />
                Check Messages
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
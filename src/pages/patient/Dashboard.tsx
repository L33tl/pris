import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  FileText,
  Calendar,
  MessageSquare,
  Download,
  TrendingUp,
  UserCheck,
  Clock,
  Activity,
  BarChart3
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { formatDate, getRecordTypeColor } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'

// Recharts imports
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts'

interface DashboardStats {
  totalRecords: number
  upcomingAppointments: number
  unreadMessages: number
  lastVisit: string | null
}

interface MedicalRecord {
  id: string
  title: string
  record_type: string
  created_at: string
  doctor_id: string
}

interface ChartData {
  month: string
  records: number
  appointments: number
}

export default function PatientDashboard() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState<DashboardStats>({
    totalRecords: 0,
    upcomingAppointments: 0,
    unreadMessages: 0,
    lastVisit: null
  })
  const [recentRecords, setRecentRecords] = useState<MedicalRecord[]>([])
  const [chartData, setChartData] = useState<ChartData[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    if (!user) return

    try {
      // Fetch total records
      const { count: recordsCount } = await supabase
        .from('medical_records')
        .select('*', { count: 'exact', head: true })
        .eq('patient_id', user.id)

      // Fetch upcoming appointments
      const { count: appointmentsCount } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('patient_id', user.id)
        .eq('status', 'confirmed')
        .gte('scheduled_at', new Date().toISOString())

      // Fetch unread messages
      const { count: messagesCount } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', user.id)
        .eq('is_read', false)

      // Fetch last visit
      const { data: lastAppointment } = await supabase
        .from('appointments')
        .select('scheduled_at')
        .eq('patient_id', user.id)
        .eq('status', 'completed')
        .order('scheduled_at', { ascending: false })
        .limit(1)
        .single()

      // Fetch recent records
      const { data: records } = await supabase
        .from('medical_records')
        .select('id, title, record_type, created_at, doctor_id')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5)

      // Fetch records for chart (last 6 months)
      const sixMonthsAgo = new Date()
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
      
      const { data: chartRecords } = await supabase
        .from('medical_records')
        .select('created_at')
        .eq('patient_id', user.id)
        .gte('created_at', sixMonthsAgo.toISOString())

      // Generate chart data
      const monthlyData: { [key: string]: { records: number, appointments: number } } = {}
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      
      // Initialize last 6 months
      for (let i = 5; i >= 0; i--) {
        const date = new Date()
        date.setMonth(date.getMonth() - i)
        const monthKey = `${monthNames[date.getMonth()]} ${date.getFullYear()}`
        monthlyData[monthKey] = { records: 0, appointments: 0 }
      }

      // Count records by month
      if (chartRecords) {
        chartRecords.forEach(record => {
          const date = new Date(record.created_at)
          const monthKey = `${monthNames[date.getMonth()]} ${date.getFullYear()}`
          if (monthlyData[monthKey]) {
            monthlyData[monthKey].records++
          }
        })
      }

      // Convert to array for chart
      const chartDataArray = Object.keys(monthlyData).map(month => ({
        month,
        records: monthlyData[month].records,
        appointments: monthlyData[month].appointments
      }))

      setStats({
        totalRecords: recordsCount || 0,
        upcomingAppointments: appointmentsCount || 0,
        unreadMessages: messagesCount || 0,
        lastVisit: lastAppointment?.scheduled_at || null
      })

      setRecentRecords(records || [])
      setChartData(chartDataArray)
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Welcome back, {user?.full_name}!
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Here's your health summary and recent activity
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Records</CardTitle>
            <FileText className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalRecords}</div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              All your medical records
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Appointments</CardTitle>
            <Calendar className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.upcomingAppointments}</div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Confirmed appointments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unread Messages</CardTitle>
            <MessageSquare className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.unreadMessages}</div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              From doctors and staff
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Visit</CardTitle>
            <Clock className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.lastVisit ? formatDate(stats.lastVisit) : 'Never'}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Most recent appointment
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common tasks you might want to perform
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button asChild className="h-auto py-4 flex flex-col items-center justify-center">
              <Link to="/patient/appointments">
                <Calendar className="h-8 w-8 mb-2" />
                <span>Book Appointment</span>
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-auto py-4 flex flex-col items-center justify-center">
              <Link to="/patient/records">
                <FileText className="h-8 w-8 mb-2" />
                <span>View Records</span>
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-auto py-4 flex flex-col items-center justify-center">
              <Link to="/patient/messages">
                <MessageSquare className="h-8 w-8 mb-2" />
                <span>Message Doctor</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Health Timeline Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Health Timeline
          </CardTitle>
          <CardDescription>
            Your medical records and health activity over the last 6 months
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="month"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '6px'
                    }}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="records"
                    name="Medical Records"
                    stroke="hsl(var(--primary))"
                    fill="hsl(var(--primary))"
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No chart data available</p>
                <p className="text-sm">Start creating medical records to see your health timeline</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent records */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Medical Records</CardTitle>
            <CardDescription>
              Your most recent medical records and documents
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentRecords.length > 0 ? (
              <div className="space-y-4">
                {recentRecords.map((record) => (
                  <div
                    key={record.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <div className="flex items-center space-x-4">
                      <div className={`px-3 py-1 rounded-full text-xs font-medium ${getRecordTypeColor(record.record_type)}`}>
                        {record.record_type.replace('_', ' ')}
                      </div>
                      <div>
                        <p className="font-medium">{record.title}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {formatDate(record.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button size="sm" variant="ghost">
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button size="sm" asChild>
                        <Link to={`/patient/records/${record.id}`}>
                          View
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">No medical records yet</p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                  Your medical records will appear here once created by your doctor
                </p>
              </div>
            )}
            <div className="mt-6">
              <Button asChild variant="outline" className="w-full">
                <Link to="/patient/records">
                  View All Records
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Health summary */}
        <Card>
          <CardHeader>
            <CardTitle>Health Summary</CardTitle>
            <CardDescription>
              Your health metrics and trends
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                    <Activity className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="font-medium">Blood Pressure</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Last reading: 120/80</p>
                  </div>
                </div>
                <div className="text-success font-medium">Normal</div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="font-medium">Heart Rate</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Last reading: 72 BPM</p>
                  </div>
                </div>
                <div className="text-success font-medium">Normal</div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-900 flex items-center justify-center">
                    <UserCheck className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <p className="font-medium">Weight</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Last reading: 75 kg</p>
                  </div>
                </div>
                <div className="text-warning font-medium">Stable</div>
              </div>
            </div>

            <div className="mt-8 p-4 bg-primary/5 rounded-lg">
              <p className="text-sm font-medium mb-2">Health Tip</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Regular exercise and a balanced diet can help maintain healthy blood pressure and cholesterol levels.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
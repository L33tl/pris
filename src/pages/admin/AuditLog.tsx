import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Filter, Download, Eye, FileDown, Share2, Calendar, User } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { formatDate, formatDateTime, getRecordTypeColor } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import toast from 'react-hot-toast'

interface AuditLogEntry {
  id: string
  record_id: string
  accessed_by: string
  action: 'view' | 'download' | 'share'
  accessed_at: string
  record_title: string
  record_type: string
  accessed_by_name: string
  accessed_by_role: string
  patient_name: string
}

export default function AuditLog() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [filteredLogs, setFilteredLogs] = useState<AuditLogEntry[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [selectedAction, setSelectedAction] = useState<string>('all')
  const [dateRange, setDateRange] = useState<string>('7days')

  useEffect(() => {
    if (user?.role !== 'admin') {
      navigate('/')
      return
    }
    fetchAuditLogs()
  }, [user])

  useEffect(() => {
    filterLogs()
  }, [logs, searchTerm, selectedAction, dateRange])

  const fetchAuditLogs = async () => {
    setIsLoading(true)
    try {
      const { data: logsData, error: logsError } = await supabase
        .from('access_log')
        .select(`
          *,
          record:medical_records!record_id(title, record_type, patient_id),
          accessed_by_profile:profiles!accessed_by(full_name, role),
          patient_profile:profiles!medical_records!patient_id(full_name)
        `)
        .order('accessed_at', { ascending: false })
        .limit(100)

      if (logsError) throw logsError

      const formattedLogs = logsData.map(log => ({
        id: log.id,
        record_id: log.record_id,
        accessed_by: log.accessed_by,
        action: log.action,
        accessed_at: log.accessed_at,
        record_title: log.record?.title || 'Unknown Record',
        record_type: log.record?.record_type || 'unknown',
        accessed_by_name: log.accessed_by_profile?.full_name || 'Unknown User',
        accessed_by_role: log.accessed_by_profile?.role || 'unknown',
        patient_name: log.patient_profile?.full_name || 'Unknown Patient'
      }))

      setLogs(formattedLogs)
      setFilteredLogs(formattedLogs)
    } catch (error: any) {
      console.error('Error fetching audit logs:', error)
      toast.error('Failed to load audit logs')
    } finally {
      setIsLoading(false)
    }
  }

  const filterLogs = () => {
    let filtered = logs

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(log =>
        log.record_title.toLowerCase().includes(term) ||
        log.accessed_by_name.toLowerCase().includes(term) ||
        log.patient_name.toLowerCase().includes(term)
      )
    }

    if (selectedAction !== 'all') {
      filtered = filtered.filter(log => log.action === selectedAction)
    }

    if (dateRange !== 'all') {
      const now = new Date()
      const cutoff = new Date()

      switch (dateRange) {
        case 'today':
          cutoff.setHours(0, 0, 0, 0)
          break
        case '7days':
          cutoff.setDate(now.getDate() - 7)
          break
        case '30days':
          cutoff.setDate(now.getDate() - 30)
          break
      }

      filtered = filtered.filter(log => new Date(log.accessed_at) >= cutoff)
    }

    setFilteredLogs(filtered)
  }

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'view':
        return <Eye className="h-4 w-4" />
      case 'download':
        return <FileDown className="h-4 w-4" />
      case 'share':
        return <Share2 className="h-4 w-4" />
      default:
        return <Eye className="h-4 w-4" />
    }
  }

  const getActionColor = (action: string) => {
    switch (action) {
      case 'view':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'download':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'share':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getRoleBadge = (role: string) => {
    let variant: 'default' | 'secondary' | 'destructive' | 'outline' = 'outline'
    
    switch (role) {
      case 'admin':
        variant = 'destructive'
        break
      case 'doctor':
        variant = 'default'
        break
      case 'patient':
        variant = 'secondary'
        break
      default:
        variant = 'outline'
    }
    
    return (
      <Badge variant={variant}>
        {role.charAt(0).toUpperCase() + role.slice(1)}
      </Badge>
    )
  }

  const handleExportLogs = async () => {
    try {
      // Create CSV content
      const headers = ['Timestamp', 'Action', 'Record', 'Record Type', 'Accessed By', 'Role', 'Patient']
      const rows = filteredLogs.map(log => [
        formatDateTime(log.accessed_at),
        log.action,
        log.record_title,
        log.record_type,
        log.accessed_by_name,
        log.accessed_by_role,
        log.patient_name
      ])

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n')

      // Create download link
      const blob = new Blob([csvContent], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success('Audit logs exported successfully')
    } catch (error: any) {
      console.error('Error exporting logs:', error)
      toast.error('Failed to export audit logs')
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Audit Log</h1>
          <p className="text-muted-foreground">
            Track all access to medical records in the system
          </p>
        </div>
        <Button onClick={handleExportLogs}>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>
            Filter audit logs by action, date, or search term
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by record, user, or patient..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div>
              <select
                value={selectedAction}
                onChange={(e) => setSelectedAction(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800"
              >
                <option value="all">All Actions</option>
                <option value="view">View</option>
                <option value="download">Download</option>
                <option value="share">Share</option>
              </select>
            </div>
            <div>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="7days">Last 7 Days</option>
                <option value="30days">Last 30 Days</option>
              </select>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button variant="outline" onClick={fetchAuditLogs}>
                <Filter className="mr-2 h-4 w-4" />
                Refresh
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Access Logs ({filteredLogs.length})</CardTitle>
          <CardDescription>
            All recorded access to medical records
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Record</TableHead>
                  <TableHead>Accessed By</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No audit logs found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="h-3 w-3" />
                          {formatDateTime(log.accessed_at)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getActionIcon(log.action)}
                          <Badge className={getActionColor(log.action)}>
                            {log.action.charAt(0).toUpperCase() + log.action.slice(1)}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{log.record_title}</p>
                          <p className="text-xs text-muted-foreground">{log.record_type}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{log.accessed_by_name}</p>
                            {getRoleBadge(log.accessed_by_role)}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-sm">{log.patient_name}</p>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/admin/records/${log.record_id}`)}
                        >
                          View Details
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Total Logs</span>
              <span className="text-2xl font-bold">{logs.length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Views</span>
              <span className="text-xl font-semibold">
                {logs.filter(l => l.action === 'view').length}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Downloads</span>
              <span className="text-xl font-semibold">
                {logs.filter(l => l.action === 'download').length}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Shares</span>
              <span className="text-xl font-semibold">
                {logs.filter(l => l.action === 'share').length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="flex items-center justify-between border-b pb-3 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${getActionColor(log.action).split(' ')[0]}`}>
                      {getActionIcon(log.action)}
                    </div>
                    <div>
                      <p className="font-medium text-sm">
                        {log.accessed_by_name} {log.action}ed "{log.record_title}"
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(log.accessed_at)}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {log.record_type}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
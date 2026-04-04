import { useState, useEffect } from 'react'
import { Search, UserCheck, UserX, Shield, FileText } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { formatDate } from '@/lib/utils'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import toast from 'react-hot-toast'

interface MedicalRecord {
  id: string
  title: string
  record_type: string
  created_at: string
  doctor_id: string
  doctor_name: string
  is_shared: boolean
  shared_with: string[]
  shared_with_names?: string[]
}

interface Doctor {
  id: string
  full_name: string
  specialization: string
  avatar_url?: string
}

export default function ShareRecords() {
  const { user } = useAuthStore()
  const [records, setRecords] = useState<MedicalRecord[]>([])
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [selectedRecord, setSelectedRecord] = useState<string | null>(null)
  const [selectedDoctor, setSelectedDoctor] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSharing, setIsSharing] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setIsLoading(true)
    try {
      // Fetch patient's records
      const { data: recordsData, error: recordsError } = await supabase
        .from('medical_records')
        .select(`
          *,
          doctor:profiles!doctor_id(full_name)
        `)
        .eq('patient_id', user?.id)
        .order('created_at', { ascending: false })

      if (recordsError) throw recordsError

      // Fetch doctors
      const { data: doctorsData, error: doctorsError } = await supabase
        .from('profiles')
        .select('id, full_name, specialization, avatar_url')
        .eq('role', 'doctor')
        .order('full_name')

      if (doctorsError) throw doctorsError

      // Format records with shared_with names
      const formattedRecords = await Promise.all(
        recordsData.map(async (record) => {
          let sharedWithNames: string[] = []
          if (record.shared_with && record.shared_with.length > 0) {
            const { data: sharedProfiles } = await supabase
              .from('profiles')
              .select('full_name')
              .in('id', record.shared_with)
            
            sharedWithNames = sharedProfiles?.map(p => p.full_name) || []
          }

          return {
            id: record.id,
            title: record.title,
            record_type: record.record_type,
            created_at: record.created_at,
            doctor_id: record.doctor_id,
            doctor_name: record.doctor?.full_name || 'Unknown Doctor',
            is_shared: record.is_shared,
            shared_with: record.shared_with || [],
            shared_with_names: sharedWithNames
          }
        })
      )

      setRecords(formattedRecords)
      setDoctors(doctorsData || [])
    } catch (error: any) {
      console.error('Error fetching data:', error)
      toast.error('Failed to load data')
    } finally {
      setIsLoading(false)
    }
  }

  const handleShareRecord = async () => {
    if (!selectedRecord || !selectedDoctor) {
      toast.error('Please select both a record and a doctor')
      return
    }

    setIsSharing(true)
    try {
      // Get current record
      const { data: record, error: fetchError } = await supabase
        .from('medical_records')
        .select('shared_with')
        .eq('id', selectedRecord)
        .single()

      if (fetchError) throw fetchError

      // Update shared_with array
      const currentShared = record.shared_with || []
      const updatedShared = [...new Set([...currentShared, selectedDoctor])]

      const { error: updateError } = await supabase
        .from('medical_records')
        .update({
          shared_with: updatedShared,
          is_shared: updatedShared.length > 0
        })
        .eq('id', selectedRecord)

      if (updateError) throw updateError

      // Log the access
      await supabase
        .from('access_log')
        .insert({
          record_id: selectedRecord,
          action: 'share',
          accessed_by: user?.id
        })

      toast.success('Record shared successfully')
      fetchData() // Refresh data
      setSelectedRecord(null)
      setSelectedDoctor(null)
    } catch (error: any) {
      console.error('Error sharing record:', error)
      toast.error('Failed to share record')
    } finally {
      setIsSharing(false)
    }
  }

  const handleRevokeAccess = async (recordId: string, doctorId: string) => {
    try {
      // Get current record
      const { data: record, error: fetchError } = await supabase
        .from('medical_records')
        .select('shared_with')
        .eq('id', recordId)
        .single()

      if (fetchError) throw fetchError

      // Remove doctor from shared_with array
      const currentShared = record.shared_with || []
      const updatedShared = currentShared.filter((id: string) => id !== doctorId)

      const { error: updateError } = await supabase
        .from('medical_records')
        .update({
          shared_with: updatedShared,
          is_shared: updatedShared.length > 0
        })
        .eq('id', recordId)

      if (updateError) throw updateError

      toast.success('Access revoked successfully')
      fetchData() // Refresh data
    } catch (error: any) {
      console.error('Error revoking access:', error)
      toast.error('Failed to revoke access')
    }
  }

  const filteredDoctors = doctors.filter(doctor =>
    doctor.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doctor.specialization.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getRecordTypeColor = (type: string) => {
    switch (type) {
      case 'diagnosis': return 'bg-blue-100 text-blue-800'
      case 'lab_result': return 'bg-green-100 text-green-800'
      case 'prescription': return 'bg-purple-100 text-purple-800'
      case 'imaging': return 'bg-amber-100 text-amber-800'
      case 'visit_note': return 'bg-cyan-100 text-cyan-800'
      default: return 'bg-gray-100 text-gray-800'
    }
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
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Share Medical Records</h1>
        <p className="text-muted-foreground">
          Grant or revoke doctor access to your medical records
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left column: Records list */}
        <Card>
          <CardHeader>
            <CardTitle>Your Records</CardTitle>
            <CardDescription>
              Select a record to share with doctors
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {records.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold">No records found</h3>
                <p className="text-muted-foreground">
                  You don't have any medical records to share yet.
                </p>
              </div>
            ) : (
              records.map(record => (
                <div
                  key={record.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedRecord === record.id
                      ? 'border-primary bg-primary/5'
                      : 'hover:bg-muted/50'
                  }`}
                  onClick={() => setSelectedRecord(record.id)}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">{record.title}</h4>
                        <Badge className={getRecordTypeColor(record.record_type)}>
                          {record.record_type.replace('_', ' ')}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        Created by Dr. {record.doctor_name} • {formatDate(record.created_at)}
                      </p>
                      
                      {record.shared_with_names && record.shared_with_names.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs text-muted-foreground">Shared with:</p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {record.shared_with_names.map((name, index) => (
                              <Badge key={index} variant="outline" className="text-xs">
                                {name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {record.is_shared && (
                        <Shield className="h-4 w-4 text-green-600" />
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Right column: Doctor selection and sharing */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Select Doctor</CardTitle>
              <CardDescription>
                Search for a doctor to share records with
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search doctors by name or specialization..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9"
                  />
                </div>

                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {filteredDoctors.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">
                      No doctors found
                    </div>
                  ) : (
                    filteredDoctors.map(doctor => (
                      <div
                        key={doctor.id}
                        className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                          selectedDoctor === doctor.id
                            ? 'border-primary bg-primary/5'
                            : 'hover:bg-muted/50'
                        }`}
                        onClick={() => setSelectedDoctor(doctor.id)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <UserCheck className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <h4 className="font-medium">Dr. {doctor.full_name}</h4>
                            <p className="text-sm text-muted-foreground">
                              {doctor.specialization}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Share Record</CardTitle>
              <CardDescription>
                Grant access to selected record
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-muted/30 rounded-lg">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Selected Record</p>
                      <p className="font-medium">
                        {selectedRecord 
                          ? records.find(r => r.id === selectedRecord)?.title
                          : 'None selected'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Selected Doctor</p>
                      <p className="font-medium">
                        {selectedDoctor 
                          ? `Dr. ${doctors.find(d => d.id === selectedDoctor)?.full_name}`
                          : 'None selected'}
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  className="w-full"
                  onClick={handleShareRecord}
                  disabled={!selectedRecord || !selectedDoctor || isSharing}
                >
                  {isSharing ? (
                    <>
                      <LoadingSpinner size="sm" className="mr-2" />
                      Sharing...
                    </>
                  ) : (
                    <>
                      <UserCheck className="mr-2 h-4 w-4" />
                      Grant Access to Record
                    </>
                  )}
                </Button>

                <p className="text-xs text-muted-foreground text-center">
                  The doctor will be able to view this record in their patient detail page.
                  You can revoke access at any time.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Currently shared records */}
      <Card>
        <CardHeader>
          <CardTitle>Currently Shared Records</CardTitle>
          <CardDescription>
            Records that are currently shared with doctors
          </CardDescription>
        </CardHeader>
        <CardContent>
          {records.filter(r => r.shared_with.length > 0).length === 0 ? (
            <div className="text-center py-8">
              <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold">No shared records</h3>
              <p className="text-muted-foreground">
                You haven't shared any records with doctors yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {records
                .filter(record => record.shared_with.length > 0)
                .map(record => (
                  <div key={record.id} className="p-4 border rounded-lg">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">{record.title}</h4>
                          <Badge className={getRecordTypeColor(record.record_type)}>
                            {record.record_type.replace('_', ' ')}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Created by Dr. {record.doctor_name} • {formatDate(record.created_at)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <h5 className="text-sm font-medium mb-2">Shared with:</h5>
                      <div className="space-y-2">
                        {record.shared_with.map((doctorId, index) => {
                          const doctor = doctors.find(d => d.id === doctorId)
                          const doctorName = doctor?.full_name || 'Unknown Doctor'
                          return (
                            <div key={doctorId} className="flex items-center justify-between p-2 bg-muted/30 rounded">
                              <div className="flex items-center gap-2">
                                <UserCheck className="h-4 w-4 text-green-600" />
                                <span>Dr. {doctorName}</span>
                                {doctor?.specialization && (
                                  <span className="text-xs text-muted-foreground">
                                    ({doctor.specialization})
                                  </span>
                                )}
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRevokeAccess(record.id, doctorId)}
                              >
                                <UserX className="h-3 w-3 mr-1" />
                                Revoke
                              </Button>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
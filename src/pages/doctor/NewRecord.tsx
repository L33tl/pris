import { useNavigate } from 'react-router-dom'
import { ArrowLeft, FilePlus } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import RecordForm from '@/components/records/RecordForm'
import toast from 'react-hot-toast'

export default function NewRecord() {
  const navigate = useNavigate()

  const handleRecordCreated = () => {
    toast.success('Medical record created successfully')
    // Navigate back to doctor dashboard or records list
    navigate('/doctor/dashboard')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Create New Medical Record</h1>
          <p className="text-muted-foreground">
            Create a new medical record for a patient
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FilePlus className="h-5 w-5" />
            New Record Form
          </CardTitle>
          <CardDescription>
            Fill out the form below to create a new medical record. All fields are required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RecordForm
            onSuccess={handleRecordCreated}
            initialData={undefined}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Tips</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="bg-primary/10 text-primary rounded-full p-1 mt-0.5">
              <div className="h-2 w-2 rounded-full bg-primary" />
            </div>
            <div>
              <p className="font-medium">Select the correct record type</p>
              <p className="text-sm text-muted-foreground">
                Different record types have different required fields. Make sure to choose the appropriate type for the data you're recording.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="bg-primary/10 text-primary rounded-full p-1 mt-0.5">
              <div className="h-2 w-2 rounded-full bg-primary" />
            </div>
            <div>
              <p className="font-medium">Verify patient information</p>
              <p className="text-sm text-muted-foreground">
                Double-check that you're creating the record for the correct patient. Records cannot be transferred between patients after creation.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="bg-primary/10 text-primary rounded-full p-1 mt-0.5">
              <div className="h-2 w-2 rounded-full bg-primary" />
            </div>
            <div>
              <p className="font-medium">Include all relevant details</p>
              <p className="text-sm text-muted-foreground">
                Provide complete and accurate information to ensure proper patient care and legal compliance.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
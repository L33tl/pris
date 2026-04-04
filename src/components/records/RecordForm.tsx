import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'

// Define form schema based on record type
const baseSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  record_type: z.enum(['diagnosis', 'lab_result', 'prescription', 'imaging', 'visit_note']),
  patient_id: z.string().min(1, 'Patient is required'),
})

const diagnosisSchema = baseSchema.extend({
  record_type: z.literal('diagnosis'),
  content: z.object({
    icd10: z.string().min(1, 'ICD-10 code is required'),
    description: z.string().min(1, 'Description is required'),
    severity: z.enum(['mild', 'moderate', 'severe']),
    notes: z.string().optional(),
  })
})

const labResultSchema = baseSchema.extend({
  record_type: z.literal('lab_result'),
  content: z.object({
    test_name: z.string().min(1, 'Test name is required'),
    lab: z.string().min(1, 'Lab name is required'),
    collected: z.string().min(1, 'Collection date is required'),
    results: z.array(z.object({
      biomarker: z.string().min(1, 'Biomarker is required'),
      value: z.number(),
      unit: z.string().min(1, 'Unit is required'),
      reference_range: z.string().min(1, 'Reference range is required'),
      status: z.enum(['normal', 'low', 'high']),
    })),
    interpretation: z.string().optional(),
  })
})

const prescriptionSchema = baseSchema.extend({
  record_type: z.literal('prescription'),
  content: z.object({
    medication: z.string().min(1, 'Medication is required'),
    dosage: z.string().min(1, 'Dosage is required'),
    frequency: z.string().min(1, 'Frequency is required'),
    duration: z.string().min(1, 'Duration is required'),
    quantity: z.number().min(1),
    refills: z.number().min(0),
    instructions: z.string().optional(),
    pharmacy: z.string().optional(),
  })
})

const visitNoteSchema = baseSchema.extend({
  record_type: z.literal('visit_note'),
  content: z.object({
    chief_complaint: z.string().optional(),
    history: z.string().optional(),
    examination: z.string().optional(),
    assessment: z.string().optional(),
    plan: z.string().optional(),
  })
})

const imagingSchema = baseSchema.extend({
  record_type: z.literal('imaging'),
  content: z.object({
    modality: z.string().min(1, 'Modality is required'),
    body_part: z.string().min(1, 'Body part is required'),
    findings: z.string().optional(),
    impression: z.string().optional(),
    radiologist: z.string().optional(),
    accession_number: z.string().optional(),
  })
})

type FormData = z.infer<typeof baseSchema> & {
  content: any
}

interface RecordFormProps {
  initialData?: any
  onSuccess?: () => void
}

export default function RecordForm({ initialData, onSuccess }: RecordFormProps) {
  const { user } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const [patients, setPatients] = useState<any[]>([])
  const [recordType, setRecordType] = useState<string>('diagnosis')

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<FormData>({
    defaultValues: initialData || {
      title: '',
      record_type: 'diagnosis',
      patient_id: '',
      content: {},
    }
  })

  useEffect(() => {
    fetchPatients()
  }, [])

  const fetchPatients = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('role', 'patient')
        .order('full_name')

      if (error) throw error
      setPatients(data || [])
    } catch (error) {
      console.error('Error fetching patients:', error)
      toast.error('Failed to load patients')
    }
  }

  const onSubmit = async (data: FormData) => {
    setIsLoading(true)
    try {
      const recordData = {
        ...data,
        doctor_id: user?.id,
        institution_id: user?.institution_id,
        attachments: [],
        is_shared: false,
        shared_with: [],
      }

      const { error } = await supabase
        .from('medical_records')
        .insert(recordData)

      if (error) throw error

      toast.success('Medical record created successfully')
      reset()
      if (onSuccess) onSuccess()
    } catch (error: any) {
      console.error('Error creating record:', error)
      toast.error(error.message || 'Failed to create record')
    } finally {
      setIsLoading(false)
    }
  }

  const renderContentFields = () => {
    switch (recordType) {
      case 'diagnosis':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">ICD-10 Code</label>
              <Input
                {...register('content.icd10')}
                placeholder="I10"
                className={errors.content?.icd10 ? 'border-red-500' : ''}
              />
              {errors.content?.icd10 && (
                <p className="text-red-500 text-sm mt-1">{errors.content.icd10.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <Textarea
                {...register('content.description')}
                placeholder="Description of diagnosis"
                className={errors.content?.description ? 'border-red-500' : ''}
                rows={3}
              />
              {errors.content?.description && (
                <p className="text-red-500 text-sm mt-1">{errors.content.description.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Severity</label>
              <Select
                {...register('content.severity')}
                options={[
                  { value: 'mild', label: 'Mild' },
                  { value: 'moderate', label: 'Moderate' },
                  { value: 'severe', label: 'Severe' },
                ]}
                className={errors.content?.severity ? 'border-red-500' : ''}
              />
              {errors.content?.severity && (
                <p className="text-red-500 text-sm mt-1">{errors.content.severity.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Notes</label>
              <Textarea
                {...register('content.notes')}
                placeholder="Additional notes"
                rows={2}
              />
            </div>
          </div>
        )

      case 'lab_result':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Test Name</label>
                <Input
                  {...register('content.test_name')}
                  placeholder="Complete Blood Count"
                  className={errors.content?.test_name ? 'border-red-500' : ''}
                />
                {errors.content?.test_name && (
                  <p className="text-red-500 text-sm mt-1">{errors.content.test_name.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Lab</label>
                <Input
                  {...register('content.lab')}
                  placeholder="City General Lab"
                  className={errors.content?.lab ? 'border-red-500' : ''}
                />
                {errors.content?.lab && (
                  <p className="text-red-500 text-sm mt-1">{errors.content.lab.message}</p>
                )}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Collection Date</label>
              <Input
                type="date"
                {...register('content.collected')}
                className={errors.content?.collected ? 'border-red-500' : ''}
              />
              {errors.content?.collected && (
                <p className="text-red-500 text-sm mt-1">{errors.content.collected.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Interpretation</label>
              <Textarea
                {...register('content.interpretation')}
                placeholder="Interpretation of results"
                rows={2}
              />
            </div>
          </div>
        )

      case 'prescription':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Medication</label>
                <Input
                  {...register('content.medication')}
                  placeholder="Lisinopril"
                  className={errors.content?.medication ? 'border-red-500' : ''}
                />
                {errors.content?.medication && (
                  <p className="text-red-500 text-sm mt-1">{errors.content.medication.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Dosage</label>
                <Input
                  {...register('content.dosage')}
                  placeholder="10mg"
                  className={errors.content?.dosage ? 'border-red-500' : ''}
                />
                {errors.content?.dosage && (
                  <p className="text-red-500 text-sm mt-1">{errors.content.dosage.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Frequency</label>
                <Input
                  {...register('content.frequency')}
                  placeholder="once daily"
                  className={errors.content?.frequency ? 'border-red-500' : ''}
                />
                {errors.content?.frequency && (
                  <p className="text-red-500 text-sm mt-1">{errors.content.frequency.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Duration</label>
                <Input
                  {...register('content.duration')}
                  placeholder="30 days"
                  className={errors.content?.duration ? 'border-red-500' : ''}
                />
                {errors.content?.duration && (
                  <p className="text-red-500 text-sm mt-1">{errors.content.duration.message}</p>
                )}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Instructions</label>
              <Textarea
                {...register('content.instructions')}
                placeholder="Take with food. Monitor for dizziness."
                rows={2}
              />
            </div>
          </div>
        )

      case 'visit_note':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Chief Complaint</label>
              <Textarea
                {...register('content.chief_complaint')}
                placeholder="Patient's main complaint"
                rows={2}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">History</label>
              <Textarea
                {...register('content.history')}
                placeholder="Relevant medical history"
                rows={2}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Assessment</label>
              <Textarea
                {...register('content.assessment')}
                placeholder="Clinical assessment"
                rows={2}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Plan</label>
              <Textarea
                {...register('content.plan')}
                placeholder="Treatment plan"
                rows={2}
              />
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{initialData ? 'Edit Medical Record' : 'Create New Medical Record'}</CardTitle>
        <CardDescription>
          Fill in the details for the medical record
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Title</label>
              <Input
                {...register('title')}
                placeholder="Hypertension Diagnosis"
                className={errors.title ? 'border-red-500' : ''}
              />
              {errors.title && (
                <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Record Type</label>
              <Select
                {...register('record_type')}
                options={[
                  { value: 'diagnosis', label: 'Diagnosis' },
                  { value: 'lab_result', label: 'Lab Result' },
                  { value: 'prescription', label: 'Prescription' },
                  { value: 'imaging', label: 'Imaging' },
                  { value: 'visit_note', label: 'Visit Note' },
                ]}
                onChange={(value) => setRecordType(value)}
                className={errors.record_type ? 'border-red-500' : ''}
              />
              {errors.record_type && (
                <p className="text-red-500 text-sm mt-1">{errors.record_type.message}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Patient</label>
            <Select
              {...register('patient_id')}
              options={patients.map(p => ({ value: p.id, label: p.full_name }))}
              placeholder="Select a patient"
              className={errors.patient_id ? 'border-red-500' : ''}
            />
            {errors.patient_id && (
              <p className="text-red-500 text-sm mt-1">{errors.patient_id.message}</p>
            )}
          </div>

          <div className="border-t pt-6">
            <h3 className="text-lg font-medium mb-4">Record Content</h3>
            {renderContentFields()}
          </div>

          <div className="flex justify-end space-x-4">
            <Button type="button" variant="outline" onClick={() => reset()}>
              Reset
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {initialData ? 'Update Record' : 'Create Record'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
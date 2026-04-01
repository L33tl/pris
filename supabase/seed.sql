-- MediConnect Demo Data
-- Version: 1.0.0

-- First, create an institution
INSERT INTO institutions (id, name, address, license_number) VALUES
  ('11111111-1111-1111-1111-111111111111', 'City General Hospital', '123 Medical Center Dr, Healthcare City', 'LIC-2024-001'),
  ('22222222-2222-2222-2222-222222222222', 'Northside Clinic', '456 Health Ave, North District', 'LIC-2024-002');

-- Note: User profiles will be created by Supabase Auth triggers in production
-- For demo purposes, we'll insert them directly (in real scenario, they'd be created via signup)

-- Demo patient profile (id matches auth.users entry)
INSERT INTO profiles (id, full_name, role, institution_id, phone, birth_date, avatar_url) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'John Patient', 'patient', '11111111-1111-1111-1111-111111111111', '+1-555-0101', '1985-06-15', 'https://api.dicebear.com/7.x/avataaars/svg?seed=John'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Sarah Wilson', 'patient', '11111111-1111-1111-1111-111111111111', '+1-555-0102', '1990-03-22', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah');

-- Demo doctor profiles
INSERT INTO profiles (id, full_name, role, specialization, institution_id, phone, avatar_url) VALUES
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Dr. Emily Chen', 'doctor', 'Cardiology', '11111111-1111-1111-1111-111111111111', '+1-555-0201', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Emily'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Dr. Michael Rodriguez', 'doctor', 'Neurology', '22222222-2222-2222-2222-222222222222', '+1-555-0202', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Michael');

-- Demo admin profile
INSERT INTO profiles (id, full_name, role, institution_id, phone, avatar_url) VALUES
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Admin User', 'admin', '11111111-1111-1111-1111-111111111111', '+1-555-0301', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin');

-- Medical records
INSERT INTO medical_records (id, patient_id, doctor_id, institution_id, record_type, title, content, attachments, is_shared, shared_with) VALUES
  -- Diagnosis record
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 'diagnosis', 'Hypertension Diagnosis',
   '{"icd10": "I10", "description": "Essential (primary) hypertension", "severity": "moderate", "notes": "Patient presents with elevated BP readings over 3 visits. Recommended lifestyle changes and medication.", "systolic": 145, "diastolic": 95, "follow_up": "2024-06-01"}',
   ARRAY['https://example.com/reports/bp_reading_2024.pdf'],
   true,
   ARRAY['cccccccc-cccc-cccc-cccc-cccccccccccc']::UUID[]),

  -- Lab result (flagged low haemoglobin)
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 'lab_result', 'Complete Blood Count',
   '{"test_name": "Complete Blood Count", "lab": "City General Lab", "collected": "2024-01-15", "results": [
      {"biomarker": "Haemoglobin", "value": 8.5, "unit": "g/dL", "reference_range": "13.5-17.5", "status": "low"},
      {"biomarker": "White Blood Cells", "value": 7.2, "unit": "10^9/L", "reference_range": "4.5-11.0", "status": "normal"},
      {"biomarker": "Platelets", "value": 250, "unit": "10^9/L", "reference_range": "150-450", "status": "normal"}
    ], "interpretation": "Patient shows signs of anemia. Recommend iron supplements and follow-up in 2 weeks."}',
   ARRAY['https://example.com/labs/cbc_2024.pdf'],
   false,
   ARRAY[]::UUID[]),

  -- Prescription
  ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 'prescription', 'Lisinopril 10mg',
   '{"medication": "Lisinopril", "dosage": "10mg", "frequency": "once daily", "duration": "30 days", "quantity": 30, "refills": 2, "instructions": "Take in the morning with food. Monitor for dizziness.", "pharmacy": "City General Pharmacy"}',
   ARRAY[]::TEXT[],
   true,
   ARRAY['cccccccc-cccc-cccc-cccc-cccccccccccc']::UUID[]),

  -- Visit note
  ('44444444-4444-4444-4444-444444444444', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'dddddddd-dddd-dddd-dddd-dddddddddddd', '22222222-2222-2222-2222-222222222222', 'visit_note', 'Annual Checkup',
   '{"chief_complaint": "Routine annual examination", "history": "Patient reports occasional headaches. No significant family history of neurological disorders.", "examination": "Neurological exam normal. Reflexes symmetric. Cranial nerves intact.", "assessment": "Healthy individual with mild tension headaches.", "plan": "Recommend stress management techniques. Follow up as needed."}',
   ARRAY[]::TEXT[],
   false,
   ARRAY[]::UUID[]),

  -- Imaging record
  ('55555555-5555-5555-5555-555555555555', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 'imaging', 'Chest X-Ray',
   '{"modality": "X-Ray", "body_part": "Chest", "findings": "Clear lung fields. No evidence of pneumonia or pleural effusion. Heart size normal.", "impression": "Normal chest x-ray.", "radiologist": "Dr. Smith", "accession_number": "XR-2024-00123"}',
   ARRAY['https://example.com/images/chest_xray_2024.dcm'],
   true,
   ARRAY['cccccccc-cccc-cccc-cccc-cccccccccccc']::UUID[]);

-- Appointments
INSERT INTO appointments (id, patient_id, doctor_id, institution_id, scheduled_at, duration_minutes, status, reason, notes) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', '2024-02-01 10:00:00+00', 30, 'completed', 'Follow-up for hypertension', 'Patient reported improvement with medication. BP 130/85.'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', '2024-02-15 14:30:00+00', 30, 'confirmed', 'Lab results review', 'Discuss anemia findings from CBC.'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'dddddddd-dddd-dddd-dddd-dddddddddddd', '22222222-2222-2222-2222-222222222222', '2024-02-20 09:00:00+00', 45, 'pending', 'Headache evaluation', 'New patient consultation.');

-- Messages
INSERT INTO messages (id, sender_id, receiver_id, subject, body, is_read, related_record_id) VALUES
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Lab Results Available', 'Your recent blood test results are now available in your portal. Please review them before our next appointment.', false, '22222222-2222-2222-2222-222222222222'),
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'Question about medication', 'Dr. Chen, I''ve been experiencing mild dizziness after taking the Lisinopril. Is this normal?', true, '33333333-3333-3333-3333-333333333333'),
  ('33333333-3333-3333-3333-333333333333', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Re: Question about medication', 'Some dizziness can be normal when starting this medication. Make sure you''re taking it with food and staying hydrated. If it persists, we may adjust the dosage.', true, '33333333-3333-3333-3333-333333333333'),
  ('44444444-4444-4444-4444-444444444444', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Welcome to Northside Clinic', 'Welcome to our practice! Please complete the new patient forms before your appointment next week.', false, NULL);

-- Access logs (simulating some activity)
INSERT INTO access_log (id, record_id, accessed_by, action) VALUES
  (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'view'),
  (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'view'),
  (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'download'),
  (gen_random_uuid(), '33333333-3333-3333-3333-333333333333', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'view'),
  (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'view');
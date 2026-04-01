-- MediConnect Database Schema
-- Version: 1.0.0

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Roles: 'patient' | 'doctor' | 'admin'
CREATE TABLE profiles (
  id UUID REFERENCES auth.users PRIMARY KEY,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('patient','doctor','admin')),
  specialization TEXT,           -- for doctors
  institution_id UUID,
  phone TEXT,
  birth_date DATE,               -- for patients
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE institutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT,
  license_number TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE medical_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES profiles(id),
  doctor_id UUID REFERENCES profiles(id),
  institution_id UUID REFERENCES institutions(id),
  record_type TEXT CHECK (record_type IN 
    ('diagnosis','lab_result','prescription','imaging','visit_note')),
  title TEXT NOT NULL,
  content JSONB NOT NULL,        -- flexible payload per type
  attachments TEXT[],            -- file URLs
  is_shared BOOLEAN DEFAULT FALSE,
  shared_with UUID[],            -- array of profile IDs
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES profiles(id),
  doctor_id UUID REFERENCES profiles(id),
  institution_id UUID REFERENCES institutions(id),
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INT DEFAULT 30,
  status TEXT CHECK (status IN 
    ('pending','confirmed','cancelled','completed')) DEFAULT 'pending',
  reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE access_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id UUID REFERENCES medical_records(id),
  accessed_by UUID REFERENCES profiles(id),
  action TEXT,                   -- 'view' | 'download' | 'share'
  accessed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID REFERENCES profiles(id),
  receiver_id UUID REFERENCES profiles(id),
  subject TEXT,
  body TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  related_record_id UUID REFERENCES medical_records(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_institution ON profiles(institution_id);
CREATE INDEX idx_medical_records_patient ON medical_records(patient_id);
CREATE INDEX idx_medical_records_doctor ON medical_records(doctor_id);
CREATE INDEX idx_medical_records_type ON medical_records(record_type);
CREATE INDEX idx_appointments_patient ON appointments(patient_id);
CREATE INDEX idx_appointments_doctor ON appointments(doctor_id);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_appointments_scheduled ON appointments(scheduled_at);
CREATE INDEX idx_access_log_record ON access_log(record_id);
CREATE INDEX idx_access_log_accessed_by ON access_log(accessed_by);
CREATE INDEX idx_messages_sender ON messages(sender_id);
CREATE INDEX idx_messages_receiver ON messages(receiver_id);
CREATE INDEX idx_messages_created ON messages(created_at);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Profiles policies
CREATE POLICY "Users can view their own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Doctors can view patient profiles they have records with" ON profiles
  FOR SELECT USING (
    auth.uid() IN (
      SELECT doctor_id FROM medical_records WHERE patient_id = profiles.id
      UNION
      SELECT doctor_id FROM appointments WHERE patient_id = profiles.id
    )
    OR
    profiles.id = ANY(
      SELECT unnest(shared_with) FROM medical_records WHERE patient_id = auth.uid()
    )
  );

CREATE POLICY "Admins have full access to profiles" ON profiles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Institutions policies
CREATE POLICY "Anyone can view institutions" ON institutions
  FOR SELECT USING (true);

CREATE POLICY "Only admins can modify institutions" ON institutions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Medical records policies
CREATE POLICY "Patients can view their own records" ON medical_records
  FOR SELECT USING (patient_id = auth.uid());

CREATE POLICY "Patients can view records shared with them" ON medical_records
  FOR SELECT USING (auth.uid() = ANY(shared_with));

CREATE POLICY "Doctors can view records they created" ON medical_records
  FOR SELECT USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can insert records for their patients" ON medical_records
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'doctor'
    ) AND doctor_id = auth.uid()
  );

CREATE POLICY "Doctors can update records they created" ON medical_records
  FOR UPDATE USING (doctor_id = auth.uid());

CREATE POLICY "Admins have full access to medical records" ON medical_records
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Appointments policies
CREATE POLICY "Patients can view their own appointments" ON appointments
  FOR SELECT USING (patient_id = auth.uid());

CREATE POLICY "Doctors can view their own appointments" ON appointments
  FOR SELECT USING (doctor_id = auth.uid());

CREATE POLICY "Patients can create appointments" ON appointments
  FOR INSERT WITH CHECK (patient_id = auth.uid());

CREATE POLICY "Doctors can update their appointments" ON appointments
  FOR UPDATE USING (doctor_id = auth.uid());

CREATE POLICY "Patients can cancel their appointments" ON appointments
  FOR UPDATE USING (
    patient_id = auth.uid() AND 
    (OLD.status = 'pending' OR OLD.status = 'confirmed')
  );

CREATE POLICY "Admins have full access to appointments" ON appointments
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Access log policies
CREATE POLICY "Anyone can insert access logs" ON access_log
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Only admins can view access logs" ON access_log
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Messages policies
CREATE POLICY "Users can view messages they sent or received" ON messages
  FOR SELECT USING (sender_id = auth.uid() OR receiver_id = auth.uid());

CREATE POLICY "Users can send messages" ON messages
  FOR INSERT WITH CHECK (sender_id = auth.uid());

CREATE POLICY "Users can mark their messages as read" ON messages
  FOR UPDATE USING (receiver_id = auth.uid());

CREATE POLICY "Admins have full access to messages" ON messages
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Create updated_at trigger for medical_records
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_medical_records_updated_at
  BEFORE UPDATE ON medical_records
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
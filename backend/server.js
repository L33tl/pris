const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Mock medical data
const patients = [
  { id: 1, name: 'John Doe', age: 45, condition: 'Hypertension', lastVisit: '2024-03-15' },
  { id: 2, name: 'Jane Smith', age: 32, condition: 'Diabetes Type 2', lastVisit: '2024-03-10' },
  { id: 3, name: 'Robert Johnson', age: 58, condition: 'Asthma', lastVisit: '2024-03-05' },
];

const medicalRecords = [
  { id: 1, patientId: 1, date: '2024-03-15', diagnosis: 'Hypertension Stage 1', treatment: 'Lisinopril 10mg daily' },
  { id: 2, patientId: 1, date: '2024-02-10', diagnosis: 'Annual Checkup', treatment: 'Routine blood work - normal' },
  { id: 3, patientId: 2, date: '2024-03-10', diagnosis: 'Diabetes Management', treatment: 'Metformin 500mg twice daily' },
];

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'MediConnect API - Secure Medical Data Exchange Platform' });
});

app.get('/api/patients', (req, res) => {
  res.json(patients);
});

app.get('/api/patients/:id', (req, res) => {
  const patient = patients.find(p => p.id === parseInt(req.params.id));
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  res.json(patient);
});

app.post('/api/patients', (req, res) => {
  const { name, age, condition, lastVisit } = req.body;
  
  if (!name || !age || !condition) {
    return res.status(400).json({ error: 'Name, age, and condition are required' });
  }
  
  const newPatient = {
    id: patients.length + 1,
    name,
    age: parseInt(age),
    condition,
    lastVisit: lastVisit || new Date().toISOString().split('T')[0]
  };
  
  patients.push(newPatient);
  res.status(201).json(newPatient);
});

app.get('/api/medical-records', (req, res) => {
  res.json(medicalRecords);
});

app.get('/api/medical-records/patient/:patientId', (req, res) => {
  const records = medicalRecords.filter(r => r.patientId === parseInt(req.params.patientId));
  res.json(records);
});

app.post('/api/medical-records', (req, res) => {
  const newRecord = {
    id: medicalRecords.length + 1,
    patientId: req.body.patientId,
    date: req.body.date || new Date().toISOString().split('T')[0],
    diagnosis: req.body.diagnosis,
    treatment: req.body.treatment
  };
  medicalRecords.push(newRecord);
  res.status(201).json(newRecord);
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`MediConnect backend server running on port ${PORT}`);
});
import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import './App.css';

interface Patient {
  id: number;
  name: string;
  age: number;
  condition: string;
  lastVisit: string;
}

interface MedicalRecord {
  id: number;
  patientId: number;
  date: string;
  diagnosis: string;
  treatment: string;
}

function App() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPatientForm, setShowPatientForm] = useState(false);
  const [newPatient, setNewPatient] = useState({
    name: '',
    age: '',
    condition: '',
    lastVisit: new Date().toISOString().split('T')[0]
  });
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [newRecord, setNewRecord] = useState({
    diagnosis: '',
    treatment: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [patientsRes, recordsRes] = await Promise.all([
        axios.get('/api/patients'),
        axios.get('/api/medical-records')
      ]);
      setPatients(patientsRes.data);
      setRecords(recordsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePatientSelect = (patient: Patient) => {
    setSelectedPatient(patient);
  };

  const getPatientRecords = (patientId: number) => {
    return records.filter(record => record.patientId === patientId);
  };

  const filteredPatients = useMemo(() => {
    if (!searchTerm.trim()) return patients;
    const term = searchTerm.toLowerCase();
    return patients.filter(patient =>
      patient.name.toLowerCase().includes(term) ||
      patient.condition.toLowerCase().includes(term) ||
      patient.age.toString().includes(term) ||
      patient.lastVisit.includes(term)
    );
  }, [patients, searchTerm]);

  const showNotification = (message: string, type: 'success' | 'error') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newPatient.name.trim() || !newPatient.age.trim() || !newPatient.condition.trim()) {
      showNotification('Please fill in all required fields', 'error');
      return;
    }

    try {
      const response = await axios.post('/api/patients', {
        name: newPatient.name,
        age: parseInt(newPatient.age),
        condition: newPatient.condition,
        lastVisit: newPatient.lastVisit
      });
      
      setPatients([...patients, response.data]);
      setNewPatient({
        name: '',
        age: '',
        condition: '',
        lastVisit: new Date().toISOString().split('T')[0]
      });
      setShowPatientForm(false);
      showNotification(`Patient "${response.data.name}" added successfully!`, 'success');
    } catch (error) {
      console.error('Error creating patient:', error);
      showNotification('Failed to create patient. Please try again.', 'error');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setNewPatient(prev => ({ ...prev, [name]: value }));
  };

  const handleRecordInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewRecord(prev => ({ ...prev, [name]: value }));
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedPatient) {
      showNotification('Please select a patient first', 'error');
      return;
    }

    if (!newRecord.diagnosis.trim() || !newRecord.treatment.trim()) {
      showNotification('Please fill in diagnosis and treatment', 'error');
      return;
    }

    try {
      const response = await axios.post('/api/medical-records', {
        patientId: selectedPatient.id,
        diagnosis: newRecord.diagnosis,
        treatment: newRecord.treatment,
        date: newRecord.date
      });
      
      setRecords([...records, response.data]);
      setNewRecord({
        diagnosis: '',
        treatment: '',
        date: new Date().toISOString().split('T')[0]
      });
      setShowRecordForm(false);
      showNotification(`Medical record added successfully!`, 'success');
    } catch (error) {
      console.error('Error creating medical record:', error);
      showNotification('Failed to create medical record. Please try again.', 'error');
    }
  };

  const toggleTheme = () => {
    setDarkMode(!darkMode);
  };

  const exportPatientData = () => {
    const data = {
      patients,
      medicalRecords: records,
      exportDate: new Date().toISOString(),
      totalPatients: patients.length,
      totalRecords: records.length
    };
    
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mediconnect-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification('Patient data exported successfully!', 'success');
  };

  if (loading) {
    return <div className="loading">Loading MediConnect data...</div>;
  }

  return (
    <div className={`App ${darkMode ? 'dark-mode' : ''}`}>
      <header className="header">
        <div className="header-content">
          <div>
            <h1>MediConnect</h1>
            <p className="subtitle">Secure Medical Data Exchange Platform</p>
          </div>
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      {notification && (
        <div className={`notification ${notification.type}`}>
          <span>{notification.message}</span>
          <button className="notification-close" onClick={() => setNotification(null)}>✕</button>
        </div>
      )}

      <main className="main-content">
        <div className="dashboard">
          <div className="patients-section">
            <div className="patients-header">
              <div className="patients-header-top">
                <h2>Patients</h2>
                <button
                  className="add-patient-btn"
                  onClick={() => setShowPatientForm(!showPatientForm)}
                >
                  {showPatientForm ? 'Cancel' : '+ Add Patient'}
                </button>
              </div>
              <div className="search-container">
                <input
                  type="text"
                  placeholder="Search patients by name, condition, age..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
                {searchTerm && (
                  <button
                    className="clear-search"
                    onClick={() => setSearchTerm('')}
                    aria-label="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {showPatientForm && (
              <div className="patient-form">
                <h3>Add New Patient</h3>
                <form onSubmit={handleCreatePatient}>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="name">Full Name *</label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={newPatient.name}
                        onChange={handleInputChange}
                        placeholder="John Doe"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="age">Age *</label>
                      <input
                        type="number"
                        id="age"
                        name="age"
                        value={newPatient.age}
                        onChange={handleInputChange}
                        placeholder="45"
                        min="0"
                        max="120"
                        required
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="condition">Medical Condition *</label>
                      <input
                        type="text"
                        id="condition"
                        name="condition"
                        value={newPatient.condition}
                        onChange={handleInputChange}
                        placeholder="Hypertension"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="lastVisit">Last Visit Date</label>
                      <input
                        type="date"
                        id="lastVisit"
                        name="lastVisit"
                        value={newPatient.lastVisit}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="submit-btn">
                      Add Patient
                    </button>
                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => setShowPatientForm(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
            <div className="patients-list">
              {filteredPatients.length > 0 ? (
                filteredPatients.map(patient => (
                  <div
                    key={patient.id}
                    className={`patient-card ${selectedPatient?.id === patient.id ? 'selected' : ''}`}
                    onClick={() => handlePatientSelect(patient)}
                  >
                    <h3>{patient.name}</h3>
                    <p>Age: {patient.age}</p>
                    <p>Condition: {patient.condition}</p>
                    <p>Last Visit: {patient.lastVisit}</p>
                  </div>
                ))
              ) : (
                <div className="no-patients">
                  <p>No patients found matching "{searchTerm}"</p>
                  <button
                    className="clear-search-btn"
                    onClick={() => setSearchTerm('')}
                  >
                    Clear search
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="records-section">
            <div className="records-header">
              <h2>
                {selectedPatient
                  ? `Medical Records for ${selectedPatient.name}`
                  : 'Select a patient to view records'
                }
              </h2>
              {selectedPatient && (
                <button
                  className="add-record-btn"
                  onClick={() => setShowRecordForm(!showRecordForm)}
                >
                  {showRecordForm ? 'Cancel' : '+ Add Record'}
                </button>
              )}
            </div>
            
            {selectedPatient && showRecordForm && (
              <div className="record-form">
                <h3>Add Medical Record</h3>
                <form onSubmit={handleCreateRecord}>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="diagnosis">Diagnosis *</label>
                      <input
                        type="text"
                        id="diagnosis"
                        name="diagnosis"
                        value={newRecord.diagnosis}
                        onChange={handleRecordInputChange}
                        placeholder="Hypertension Stage 1"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="date">Date</label>
                      <input
                        type="date"
                        id="date"
                        name="date"
                        value={newRecord.date}
                        onChange={handleRecordInputChange}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label htmlFor="treatment">Treatment *</label>
                    <textarea
                      id="treatment"
                      name="treatment"
                      value={newRecord.treatment}
                      onChange={handleRecordInputChange}
                      placeholder="Lisinopril 10mg daily"
                      rows={3}
                      required
                    />
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="submit-btn">
                      Add Record
                    </button>
                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => setShowRecordForm(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
            
            {selectedPatient && (
              <div className="records-list">
                {getPatientRecords(selectedPatient.id).map(record => (
                  <div key={record.id} className="record-card">
                    <div className="record-header">
                      <span className="record-date">{record.date}</span>
                      <span className="record-id">Record #{record.id}</span>
                    </div>
                    <div className="record-details">
                      <p><strong>Diagnosis:</strong> {record.diagnosis}</p>
                      <p><strong>Treatment:</strong> {record.treatment}</p>
                    </div>
                  </div>
                ))}
                {getPatientRecords(selectedPatient.id).length === 0 && !showRecordForm && (
                  <p className="no-records">No medical records found for this patient.</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="stats-section">
          <div className="stat-card">
            <h3>Total Patients</h3>
            <p className="stat-number">{patients.length}</p>
          </div>
          <div className="stat-card">
            <h3>Total Records</h3>
            <p className="stat-number">{records.length}</p>
          </div>
          <div className="stat-card">
            <h3>Platform Status</h3>
            <p className="stat-status">Secure & Operational</p>
          </div>
          <div className="stat-card">
            <h3>Data Export</h3>
            <button className="export-button" onClick={exportPatientData}>
              Export JSON
            </button>
            <p className="stat-hint">Download patient data</p>
          </div>
        </div>

        <div className="charts-section">
          <h3>Patient Statistics</h3>
          <div className="charts-grid">
            <div className="chart-card">
              <h4>Age Distribution</h4>
              <div className="age-chart">
                {(() => {
                  const ageGroups = [
                    { label: '0-18', max: 18, color: '#4285f4' },
                    { label: '19-35', max: 35, color: '#34a853' },
                    { label: '36-50', max: 50, color: '#fbbc05' },
                    { label: '51-65', max: 65, color: '#ea4335' },
                    { label: '66+', max: 120, color: '#8e44ad' }
                  ];
                  
                  const counts = ageGroups.map(group =>
                    patients.filter(p => {
                      if (group.label === '66+') return p.age >= 66;
                      const prevGroup = ageGroups[ageGroups.indexOf(group) - 1];
                      const min = prevGroup ? prevGroup.max + 1 : 0;
                      return p.age >= min && p.age <= group.max;
                    }).length
                  );
                  
                  const maxCount = Math.max(...counts, 1);
                  
                  return (
                    <div className="age-bars">
                      {ageGroups.map((group, index) => {
                        const count = counts[index];
                        const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
                        return (
                          <div key={group.label} className="age-bar-container">
                            <div className="age-bar-label">{group.label}</div>
                            <div className="age-bar">
                              <div
                                className="age-bar-fill"
                                style={{
                                  width: `${percentage}%`,
                                  backgroundColor: group.color
                                }}
                              ></div>
                            </div>
                            <div className="age-bar-count">{count} patients</div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>
            
            <div className="chart-card">
              <h4>Common Conditions</h4>
              <div className="conditions-list">
                {(() => {
                  const conditionCounts: Record<string, number> = {};
                  patients.forEach(p => {
                    conditionCounts[p.condition] = (conditionCounts[p.condition] || 0) + 1;
                  });
                  
                  const sortedConditions = Object.entries(conditionCounts)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5);
                  
                  const maxCount = sortedConditions.length > 0 ? Math.max(...sortedConditions.map(c => c[1])) : 1;
                  
                  return (
                    <div className="condition-bars">
                      {sortedConditions.map(([condition, count]) => {
                        const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
                        return (
                          <div key={condition} className="condition-bar-container">
                            <div className="condition-label">{condition}</div>
                            <div className="condition-bar">
                              <div
                                className="condition-bar-fill"
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                            <div className="condition-count">{count}</div>
                          </div>
                        );
                      })}
                      {sortedConditions.length === 0 && (
                        <p className="no-data">No condition data available</p>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>

        <div className="info-section">
          <h3>About MediConnect</h3>
          <p>
            MediConnect is a universal platform for exchanging medical data between patients,
            doctors, and medical institutions, ensuring security and confidentiality of information.
          </p>
          <p className="security-note">
            🔒 All data is encrypted and transmitted securely using industry-standard protocols.
          </p>
        </div>
      </main>

      <footer className="footer">
        <p>© 2024 MediConnect. For demonstration purposes only.</p>
      </footer>
    </div>
  );
}

export default App;
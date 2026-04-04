import { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Layout from './components/layout/Layout'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import PatientDashboard from './pages/patient/Dashboard'
import DoctorDashboard from './pages/doctor/Dashboard'
import AdminDashboard from './pages/admin/Dashboard'
import LoadingSpinner from './components/ui/LoadingSpinner'
import { useAuthStore } from './store/authStore'

// Lazy load pages for better performance
const PatientList = lazy(() => import('./pages/doctor/PatientList'))
const PatientDetail = lazy(() => import('./pages/doctor/PatientDetail'))
const NewRecord = lazy(() => import('./pages/doctor/NewRecord'))
const DoctorAppointments = lazy(() => import('./pages/doctor/Appointments'))
const DoctorMessages = lazy(() => import('./pages/doctor/Messages'))
const MyRecords = lazy(() => import('./pages/patient/MyRecords'))
const ShareRecords = lazy(() => import('./pages/patient/ShareRecords'))
const PatientAppointments = lazy(() => import('./pages/patient/Appointments'))
const PatientMessages = lazy(() => import('./pages/patient/Messages'))
const UserManagement = lazy(() => import('./pages/admin/UserManagement'))
const AuditLog = lazy(() => import('./pages/admin/AuditLog'))
const Settings = lazy(() => import('./pages/Settings'))

function App() {
  const { user, isLoading } = useAuthStore()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <>
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'hsl(var(--background))',
            color: 'hsl(var(--foreground))',
            border: '1px solid hsl(var(--border))',
          },
        }}
      />
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/" />} />
          <Route path="/register" element={!user ? <RegisterPage /> : <Navigate to="/" />} />
          
          {/* Protected routes */}
          <Route path="/" element={user ? <Layout /> : <Navigate to="/login" />}>
            <Route index element={
              user?.role === 'patient' ? <Navigate to="/patient/dashboard" /> :
              user?.role === 'doctor' ? <Navigate to="/doctor/dashboard" /> :
              user?.role === 'admin' ? <Navigate to="/admin/dashboard" /> :
              <Navigate to="/login" />
            } />
            
            {/* Patient routes */}
            <Route path="patient">
              <Route path="dashboard" element={user?.role === 'patient' ? <PatientDashboard /> : <Navigate to="/" />} />
              <Route path="records" element={user?.role === 'patient' ? <MyRecords /> : <Navigate to="/" />} />
              <Route path="appointments" element={user?.role === 'patient' ? <PatientAppointments /> : <Navigate to="/" />} />
              <Route path="messages" element={user?.role === 'patient' ? <PatientMessages /> : <Navigate to="/" />} />
              <Route path="share" element={user?.role === 'patient' ? <ShareRecords /> : <Navigate to="/" />} />
            </Route>
            
            {/* Doctor routes */}
            <Route path="doctor">
              <Route path="dashboard" element={user?.role === 'doctor' ? <DoctorDashboard /> : <Navigate to="/" />} />
              <Route path="patients" element={user?.role === 'doctor' ? <PatientList /> : <Navigate to="/" />} />
              <Route path="patients/:id" element={user?.role === 'doctor' ? <PatientDetail /> : <Navigate to="/" />} />
              <Route path="records/new" element={user?.role === 'doctor' ? <NewRecord /> : <Navigate to="/" />} />
              <Route path="appointments" element={user?.role === 'doctor' ? <DoctorAppointments /> : <Navigate to="/" />} />
              <Route path="messages" element={user?.role === 'doctor' ? <DoctorMessages /> : <Navigate to="/" />} />
            </Route>
            
            {/* Admin routes */}
            <Route path="admin">
              <Route path="dashboard" element={user?.role === 'admin' ? <AdminDashboard /> : <Navigate to="/" />} />
              <Route path="users" element={user?.role === 'admin' ? <UserManagement /> : <Navigate to="/" />} />
              <Route path="audit" element={user?.role === 'admin' ? <AuditLog /> : <Navigate to="/" />} />
            </Route>
            
            {/* Common routes (available to all authenticated users) */}
            <Route path="settings" element={<Settings />} />
          </Route>
          
          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Suspense>
    </>
  )
}

export default App
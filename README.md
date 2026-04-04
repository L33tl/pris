# MediConnect - Secure Medical Data Exchange Platform

A full-stack medical data exchange platform built with React, TypeScript, and Supabase. This platform enables secure sharing of medical records between patients, doctors, and medical institutions with robust access control and audit logging.

## 🚀 Features

### Core Functionality
- **Role-based Authentication**: Patient, Doctor, and Admin roles with different permissions
- **Medical Records Management**: Create, view, update, and share medical records with 5 content types (Diagnosis, Lab Results, Prescriptions, Imaging, Visit Notes)
- **Appointment Scheduling**: Book, confirm, and manage medical appointments with calendar view
- **Secure Messaging**: Encrypted messaging between patients and doctors with conversation threads
- **Audit Logging**: Track all access to medical records for compliance
- **PDF Export**: Export medical records as PDF documents with professional formatting
- **Data Visualization**: Interactive charts showing medical record trends over time
- **Patient Management**: Doctors can view patient lists and detailed profiles
- **Admin Dashboard**: User management, audit logs, and system monitoring

### Security Features
- Row Level Security (RLS) policies in Supabase for data isolation
- Comprehensive input sanitization and validation using Zod schemas
- Role-based access control with granular permissions
- Comprehensive audit logging of all sensitive operations
- Secure file upload with size and type restrictions
- XSS and SQL injection prevention
- Client-side rate limiting
- Demo accounts auto-seeding on first load

## 🏗️ Architecture

```
Frontend (React + TypeScript)
    │
    ├── React Router v6 (Routing)
    ├── Zustand (State Management)
    ├── Tailwind CSS + shadcn/ui (Styling)
    ├── Recharts (Data Visualization)
    └── jsPDF (PDF Generation)
    │
Backend (Supabase)
    │
    ├── PostgreSQL Database
    ├── Row Level Security (RLS)
    ├── Authentication & Authorization
    ├── Real-time Subscriptions
    └── Storage (File Uploads)
```

## 📦 Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS + shadcn/ui components
- **State Management**: Zustand
- **Routing**: React Router v6
- **Backend/DB**: Supabase (Auth + PostgreSQL + RLS)
- **Charts**: Recharts
- **PDF Export**: jsPDF
- **Icons**: Lucide React
- **Forms**: React Hook Form + Zod validation

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (optional, for local development)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd mediconnect
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your Supabase credentials if needed
   ```

3. **Start the application with Docker**
   ```bash
   docker-compose up -d
   ```

4. **Access the application**
   - Frontend: http://localhost:5173
   - Supabase Studio: http://localhost:54323 (if using local Supabase)

### Demo Accounts & Auto-Seeding

The application includes automatic demo account seeding on first load. When you first run the application in development mode, the following demo accounts will be automatically created:

#### Primary Demo Accounts:
- **Patient**: `patient@demo.com` / `Demo1234!` (John Patient)
- **Doctor**: `doctor@demo.com` / `Demo1234!` (Dr. Emily Chen - Cardiology)
- **Admin**: `admin@demo.com` / `Demo1234!` (Admin User)

#### Additional Demo Accounts:
- **Patient 2**: `patient2@demo.com` / `Demo1234!` (Sarah Wilson)
- **Doctor 2**: `doctor2@demo.com` / `Demo1234!` (Dr. Michael Rodriguez - Neurology)

#### Demo Data Includes:
- 2 medical institutions
- 5 sample medical records (diagnosis, lab results, prescriptions, imaging, visit notes)
- 3 appointments (completed, confirmed, pending)
- 4 secure messages between patients and doctors
- Access logs for audit trail

The auto-seeding feature runs only in development environment (localhost) and creates accounts with pre-seeded medical data for testing all features.

## 📁 Project Structure

```
src/
├── components/
│   ├── layout/           # Layout components (Sidebar, Header, Navigation)
│   ├── records/          # Medical record components (RecordCard, RecordDetail, RecordForm)
│   ├── appointments/     # Appointment components (AppointmentCard, BookingForm)
│   ├── messages/         # Messaging components (MessageThread)
│   └── ui/              # Reusable UI components (Button, Card, Input, Table, Dialog, Tabs, etc.)
├── pages/
│   ├── auth/            # Authentication pages (Login, Register)
│   ├── patient/         # Patient pages (Dashboard, MyRecords, Appointments, Messages, ShareRecords)
│   ├── doctor/          # Doctor pages (Dashboard, PatientList, PatientDetail, NewRecord, Appointments, Messages)
│   ├── admin/           # Admin pages (Dashboard, UserManagement, AuditLog)
│   └── Settings.tsx     # Common settings page
├── store/               # Zustand stores (authStore)
├── lib/                 # Utilities and configurations
│   ├── supabase.ts      # Supabase client configuration
│   ├── utils.ts         # General utility functions
│   ├── security.ts      # Security utilities (validation, sanitization)
│   ├── pdfExport.ts     # PDF generation utilities
│   └── demoSeeding.ts   # Demo accounts auto-seeding
└── App.tsx              # Main application with routing
```

## 🗄️ Database Schema

The database includes the following tables with RLS policies:

- `profiles` - User profiles with roles (patient, doctor, admin)
- `institutions` - Medical institutions
- `medical_records` - Medical records with flexible JSON content
- `appointments` - Appointment scheduling
- `access_log` - Audit trail for record access
- `messages` - Secure messaging

## 🔒 Security Implementation

1. **Authentication**: Supabase Auth with email/password
2. **Authorization**: Role-based access control
3. **Data Protection**: Row Level Security policies
4. **Input Validation**: Zod schema validation
5. **Audit Trail**: All record access is logged
6. **File Upload**: Size and type restrictions (10MB max, PDF/JPEG/PNG/DICOM)

## 🧪 Testing the Demo Scenario

### Complete End-to-End Workflow:

1. **Initial Setup**
   - Start the application (auto-seeding creates demo accounts and data)
   - Login as `doctor@demo.com` / `Demo1234!`

2. **Doctor Workflow**
   - View doctor dashboard with patient statistics
   - Navigate to Patients → View patient list
   - Select John Patient → View patient details and medical history
   - Create a new medical record (Diagnosis, Lab Result, or Prescription)
   - Navigate to Appointments → View and manage appointments
   - Navigate to Messages → Send secure message to patient

3. **Patient Workflow**
   - Logout and login as `patient@demo.com` / `Demo1234!`
   - View patient dashboard with medical record timeline chart
   - Navigate to My Records → View all medical records
   - Select a record → View details in RecordDetail modal
   - Download a record as PDF using the PDF export feature
   - Navigate to Share Records → Share a record with a doctor
   - Navigate to Appointments → Book a new appointment
   - Navigate to Messages → Read and reply to doctor messages

4. **Admin Workflow**
   - Logout and login as `admin@demo.com` / `Demo1234!`
   - View admin dashboard with system statistics
   - Navigate to User Management → View all users, deactivate/reactivate accounts
   - Navigate to Audit Log → View all access logs and security events
   - Navigate to Settings → Configure system preferences

5. **Security Testing**
   - Try accessing doctor-only pages as patient (should be blocked)
   - Test input validation on forms (invalid emails, weak passwords)
   - Verify audit logs track all sensitive operations
   - Test PDF export functionality with different record types

### Key Features to Verify:
- ✅ Role-based navigation and access control
- ✅ Medical record CRUD operations with 5 content types
- ✅ Appointment booking and management
- ✅ Secure messaging with conversation threads
- ✅ PDF export with professional formatting
- ✅ Data visualization with Recharts timeline
- ✅ Auto-seeding of demo accounts and data
- ✅ Comprehensive security features and input validation
- ✅ Audit logging and user management

## 📄 API Documentation

The application uses Supabase client library for all database operations. Key operations include:

- `supabase.auth` - Authentication methods
- `supabase.from('table')` - Database queries with RLS
- `supabase.storage` - File upload/download

## 🆕 Recently Implemented Features

The following features have been recently implemented to complete the MediConnect prototype:

### 1. **Enhanced UI Components**
   - Complete set of shadcn/ui components (Table, Dialog, Tabs, Select, Textarea)
   - Responsive layouts for all screen sizes
   - Consistent design system with Tailwind CSS

### 2. **Medical Records Module**
   - `RecordDetail` component for viewing full records with type-specific rendering
   - `RecordForm` component for creating/editing all 5 record types
   - PDF export functionality with jsPDF for professional document generation

### 3. **Appointments Module**
   - `AppointmentCard` component for displaying appointment details
   - `BookingForm` component for scheduling new appointments
   - Patient and doctor appointment pages with calendar views

### 4. **Messaging System**
   - `MessageThread` component for conversation views
   - Patient and doctor messaging pages with real-time-like updates
   - Secure message composition and history

### 5. **Patient Management**
   - `PatientList` page for doctors to view all patients
   - `PatientDetail` page for viewing patient profiles and medical history
   - `NewRecord` page for doctors to create medical records

### 6. **Admin Features**
   - `UserManagement` page for admin user management
   - `AuditLog` page for viewing access logs and security events
   - Admin dashboard with system statistics

### 7. **Data Visualization**
   - Recharts timeline on patient dashboard showing medical records over last 6 months
   - Interactive charts with tooltips and responsive design

### 8. **Security Enhancements**
   - Comprehensive security utilities (`src/lib/security.ts`)
   - Input validation, sanitization, and security checks
   - XSS and SQL injection prevention
   - Rate limiting and audit logging

### 9. **Demo & Usability**
   - Auto-seeding of demo accounts on first load (`src/lib/demoSeeding.ts`)
   - Complete routing for all pages with role-based access control
   - Settings page for user preferences
   - Comprehensive error handling and user feedback

## 🚧 Development

### Running without Docker
```bash
npm install
npm run dev
```

### Database Migrations
Migrations are located in `supabase/migrations/`. To apply migrations:

```bash
# Using Docker Compose
docker-compose exec supabase psql -U postgres -d mediconnect -f /docker-entrypoint-initdb.d/001_initial.sql
```

### Seeding Data
Demo data is automatically seeded when the database initializes. See `supabase/seed.sql`.

## 📝 License

This project is for demonstration purposes. Not intended for production use without proper security review and compliance with healthcare regulations (HIPAA, GDPR, etc.).

## ⚠️ Limitations

- This is a prototype/demo application
- Not HIPAA compliant out of the box
- Requires additional security measures for production
- Real email notifications are simulated with console.log
- File upload uses mock URLs

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📞 Support

For issues and questions, please open an issue in the repository.
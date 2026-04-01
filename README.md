# MediConnect - Secure Medical Data Exchange Platform

A full-stack medical data exchange platform built with React, TypeScript, and Supabase. This platform enables secure sharing of medical records between patients, doctors, and medical institutions with robust access control and audit logging.

## 🚀 Features

### Core Functionality
- **Role-based Authentication**: Patient, Doctor, and Admin roles with different permissions
- **Medical Records Management**: Create, view, update, and share medical records
- **Appointment Scheduling**: Book, confirm, and manage medical appointments
- **Secure Messaging**: Encrypted messaging between patients and doctors
- **Audit Logging**: Track all access to medical records for compliance
- **PDF Export**: Export medical records as PDF documents

### Security Features
- Row Level Security (RLS) policies in Supabase
- Input sanitization and validation
- Access control based on user roles
- Comprehensive audit logging
- Secure file upload with size and type restrictions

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

### Demo Accounts

The application comes with pre-configured demo accounts:

- **Patient**: `patient@demo.com` / `Demo1234!`
- **Doctor**: `doctor@demo.com` / `Demo1234!`
- **Admin**: `admin@demo.com` / `Demo1234!`

## 📁 Project Structure

```
src/
├── components/
│   ├── layout/           # Layout components (Sidebar, Header)
│   ├── records/          # Medical record components
│   ├── appointments/     # Appointment components
│   ├── messages/         # Messaging components
│   └── ui/              # Reusable UI components
├── pages/
│   ├── auth/            # Authentication pages
│   ├── patient/         # Patient-specific pages
│   ├── doctor/          # Doctor-specific pages
│   └── admin/           # Admin pages
├── hooks/               # Custom React hooks
├── store/               # Zustand stores
└── lib/                 # Utilities and configurations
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

1. **Login as Doctor** → Create a "Lab Result" record for the demo patient
2. **Login as Patient** → View the record → Share it with the doctor
3. **Patient books an appointment** with the doctor for tomorrow 10:00
4. **Doctor confirms the appointment** and adds a visit note
5. **Patient downloads the lab result** as PDF
6. **Login as Admin** → View audit log showing the patient's PDF download

## 📄 API Documentation

The application uses Supabase client library for all database operations. Key operations include:

- `supabase.auth` - Authentication methods
- `supabase.from('table')` - Database queries with RLS
- `supabase.storage` - File upload/download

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
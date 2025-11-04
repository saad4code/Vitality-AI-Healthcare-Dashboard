# Vitality AI - Healthcare Dashboard

A Next.js-based healthcare dashboard with AI-powered predictive analytics for patient risk assessment.

## Features

### Admin Features
- User management (create, view, delete clinicians and admins)
- System-wide metrics and analytics
- Overview of all patients and risk assessments across the platform

### Clinician Features
- Patient data upload via CSV
- Patient list with search and filtering
- Individual patient profiles with detailed vital signs
- AI-powered risk prediction with explainability
- Risk assessment reports (exportable)
- Dashboard with visualizations

### AI Risk Prediction
- Risk scoring from 0-100
- Risk categorization (Low, Medium, High)
- Top 3 contributing factors with impact scores
- Explainable AI for clinical decision support

## Tech Stack

- **Framework**: Next.js 13 (App Router)
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth with email/password
- **UI Components**: shadcn/ui + Radix UI
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Type Safety**: TypeScript

## Database Schema

### Tables
- **profiles**: User accounts with role-based access (admin/clinician)
- **patients**: Patient records with demographics and vital signs
- **risk_predictions**: AI-generated risk assessments with contributing factors

### Security
- Row Level Security (RLS) enabled on all tables
- Clinicians can only access their own patients
- Admins have full access to manage users and view metrics

## Getting Started

### Prerequisites
- Node.js 18+ installed
- Supabase account and project

### Installation

1. Install dependencies:
```bash
npm install
```

2. Environment variables are pre-configured in `.env`

3. Database migrations have been applied automatically

4. Start the development server:
```bash
npm run dev
```

5. Build for production:
```bash
npm run build
npm run start
```

## Usage

### First Time Setup

1. Register an account at `/auth/register`
   - Choose role: Admin or Clinician

2. For Admins:
   - Navigate to `/dashboard/admin`
   - Create clinician accounts
   - View system-wide metrics

3. For Clinicians:
   - Navigate to `/dashboard/upload`
   - Download the CSV template
   - Upload patient data
   - View patients and run risk assessments

### CSV Upload Format

Required fields:
- patient_id
- full_name
- age
- gender
- blood_pressure_systolic
- blood_pressure_diastolic
- heart_rate
- temperature
- blood_sugar
- cholesterol
- bmi
- smoking (true/false)
- diabetes (true/false)
- hypertension (true/false)

### Risk Assessment

1. Navigate to a patient profile
2. Click "Run Risk Analysis"
3. View risk score, category, and contributing factors
4. Export report for clinical documentation

## Project Structure

```
├── app/
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # Dashboard layouts and pages
│   │   ├── admin/         # Admin-only pages
│   │   ├── patients/      # Patient management
│   │   └── upload/        # CSV upload
│   ├── layout.tsx         # Root layout with AuthProvider
│   └── page.tsx           # Landing page
├── components/
│   └── ui/                # shadcn/ui components
├── contexts/
│   └── AuthContext.tsx    # Authentication state management
├── lib/
│   ├── auth.ts            # Authentication utilities
│   ├── risk-prediction.ts # AI risk calculation engine
│   ├── supabase.ts        # Supabase client and types
│   └── utils.ts           # Utility functions
└── hooks/                 # Custom React hooks
```

## AI Risk Model

The risk prediction algorithm considers:
- Age (higher risk for 60+)
- Blood pressure levels
- Heart rate abnormalities
- Blood sugar levels
- Cholesterol levels
- BMI (obesity indicators)
- Smoking status
- Pre-existing conditions (diabetes, hypertension)

Each factor contributes a weighted score, with the top 3 factors displayed for explainability.

## Security & Compliance

- HIPAA/GDPR-ready architecture
- Row Level Security on all database tables
- Role-based access control
- Secure authentication with Supabase
- No client-side storage of sensitive data

## License

This is a demonstration project for Vitality AI.

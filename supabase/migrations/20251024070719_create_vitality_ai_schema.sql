/*
  # Vitality AI Healthcare Dashboard Schema

  ## Overview
  This migration creates the core database structure for the Vitality AI healthcare dashboard,
  supporting admin and clinician roles, patient data management, and AI risk predictions.

  ## New Tables

  ### 1. profiles
  - `id` (uuid, primary key) - References auth.users
  - `email` (text, unique) - User email
  - `full_name` (text) - User's full name
  - `role` (text) - User role: 'admin' or 'clinician'
  - `created_at` (timestamptz) - Account creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### 2. patients
  - `id` (uuid, primary key) - Unique patient identifier
  - `clinician_id` (uuid) - References profiles.id
  - `patient_id` (text) - External patient identifier
  - `full_name` (text) - Patient's full name
  - `age` (integer) - Patient age
  - `gender` (text) - Patient gender
  - `blood_pressure_systolic` (integer) - Systolic BP
  - `blood_pressure_diastolic` (integer) - Diastolic BP
  - `heart_rate` (integer) - Heart rate in bpm
  - `temperature` (numeric) - Body temperature
  - `blood_sugar` (numeric) - Blood glucose level
  - `cholesterol` (numeric) - Cholesterol level
  - `bmi` (numeric) - Body Mass Index
  - `smoking` (boolean) - Smoking status
  - `diabetes` (boolean) - Diabetes diagnosis
  - `hypertension` (boolean) - Hypertension diagnosis
  - `uploaded_at` (timestamptz) - Data upload timestamp

  ### 3. risk_predictions
  - `id` (uuid, primary key) - Unique prediction identifier
  - `patient_id` (uuid) - References patients.id
  - `clinician_id` (uuid) - References profiles.id
  - `risk_score` (numeric) - Risk score 0-100
  - `risk_category` (text) - 'Low', 'Medium', or 'High'
  - `contributing_factors` (jsonb) - Top contributing features
  - `prediction_date` (timestamptz) - When prediction was generated
  - `model_version` (text) - AI model version used

  ## Security
  - Enable RLS on all tables
  - Admins can manage all data
  - Clinicians can only access their own patients and predictions
  - Profiles are readable by authenticated users, writable only by owner or admin
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'clinician')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can insert profiles"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete profiles"
  ON profiles FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Create patients table
CREATE TABLE IF NOT EXISTS patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinician_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  patient_id text NOT NULL,
  full_name text NOT NULL,
  age integer NOT NULL CHECK (age > 0 AND age < 150),
  gender text NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
  blood_pressure_systolic integer CHECK (blood_pressure_systolic > 0),
  blood_pressure_diastolic integer CHECK (blood_pressure_diastolic > 0),
  heart_rate integer CHECK (heart_rate > 0),
  temperature numeric(4,1) CHECK (temperature > 0),
  blood_sugar numeric(6,2) CHECK (blood_sugar > 0),
  cholesterol numeric(6,2) CHECK (cholesterol > 0),
  bmi numeric(4,1) CHECK (bmi > 0),
  smoking boolean DEFAULT false,
  diabetes boolean DEFAULT false,
  hypertension boolean DEFAULT false,
  uploaded_at timestamptz DEFAULT now()
);

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;

-- Patients policies
CREATE POLICY "Clinicians can view own patients"
  ON patients FOR SELECT
  TO authenticated
  USING (
    clinician_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Clinicians can insert own patients"
  ON patients FOR INSERT
  TO authenticated
  WITH CHECK (clinician_id = auth.uid());

CREATE POLICY "Clinicians can update own patients"
  ON patients FOR UPDATE
  TO authenticated
  USING (clinician_id = auth.uid())
  WITH CHECK (clinician_id = auth.uid());

CREATE POLICY "Clinicians can delete own patients"
  ON patients FOR DELETE
  TO authenticated
  USING (
    clinician_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Create risk_predictions table
CREATE TABLE IF NOT EXISTS risk_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  clinician_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  risk_score numeric(5,2) NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
  risk_category text NOT NULL CHECK (risk_category IN ('Low', 'Medium', 'High')),
  contributing_factors jsonb NOT NULL DEFAULT '[]'::jsonb,
  prediction_date timestamptz DEFAULT now(),
  model_version text DEFAULT 'v1.0'
);

ALTER TABLE risk_predictions ENABLE ROW LEVEL SECURITY;

-- Risk predictions policies
CREATE POLICY "Clinicians can view own predictions"
  ON risk_predictions FOR SELECT
  TO authenticated
  USING (
    clinician_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Clinicians can insert own predictions"
  ON risk_predictions FOR INSERT
  TO authenticated
  WITH CHECK (clinician_id = auth.uid());

CREATE POLICY "Clinicians can delete own predictions"
  ON risk_predictions FOR DELETE
  TO authenticated
  USING (
    clinician_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_patients_clinician_id ON patients(clinician_id);
CREATE INDEX IF NOT EXISTS idx_risk_predictions_patient_id ON risk_predictions(patient_id);
CREATE INDEX IF NOT EXISTS idx_risk_predictions_clinician_id ON risk_predictions(clinician_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
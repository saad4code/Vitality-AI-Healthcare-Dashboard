import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Create a Supabase client optimized for browser environments using SSR helpers
// This approach eliminates the "Critical dependency" warnings
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);

// For backward compatibility, keep the async function but return the same client
export async function getSupabase() {
  return supabase;
}

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'clinician';
  created_at: string;
  updated_at: string;
};

export type Patient = {
  id: string;
  clinician_id: string;
  patient_id: string;
  full_name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  blood_pressure_systolic: number;
  blood_pressure_diastolic: number;
  heart_rate: number;
  temperature: number;
  blood_sugar: number;
  cholesterol: number;
  bmi: number;
  smoking: boolean;
  diabetes: boolean;
  hypertension: boolean;
  uploaded_at: string;
};

export type RiskPrediction = {
  id: string;
  patient_id: string;
  clinician_id: string;
  risk_score: number;
  risk_category: 'Low' | 'Medium' | 'High';
  contributing_factors: Array<{ feature: string; impact: number }>;
  prediction_date: string;
  model_version: string;
};

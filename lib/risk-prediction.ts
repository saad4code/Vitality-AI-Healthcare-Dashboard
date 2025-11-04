import { Patient } from './supabase';

export type ContributingFactor = {
  feature: string;
  impact: number;
};

export type RiskAnalysis = {
  riskScore: number;
  riskCategory: 'Low' | 'Medium' | 'High';
  contributingFactors: ContributingFactor[];
};

export function calculateRiskScore(patient: Patient): RiskAnalysis {
  let riskScore = 0;
  const factors: ContributingFactor[] = [];

  if (patient.age >= 60) {
    const ageImpact = Math.min((patient.age - 60) * 0.5, 15);
    riskScore += ageImpact;
    factors.push({ feature: 'Age', impact: ageImpact });
  } else if (patient.age >= 45) {
    const ageImpact = (patient.age - 45) * 0.3;
    riskScore += ageImpact;
    factors.push({ feature: 'Age', impact: ageImpact });
  }

  if (patient.blood_pressure_systolic >= 140 || patient.blood_pressure_diastolic >= 90) {
    const bpImpact = patient.blood_pressure_systolic >= 160 ? 15 : 10;
    riskScore += bpImpact;
    factors.push({ feature: 'Blood Pressure', impact: bpImpact });
  }

  if (patient.heart_rate > 100) {
    const hrImpact = Math.min((patient.heart_rate - 100) * 0.2, 8);
    riskScore += hrImpact;
    factors.push({ feature: 'Heart Rate', impact: hrImpact });
  } else if (patient.heart_rate < 60) {
    const hrImpact = Math.min((60 - patient.heart_rate) * 0.15, 6);
    riskScore += hrImpact;
    factors.push({ feature: 'Heart Rate', impact: hrImpact });
  }

  if (patient.blood_sugar > 125) {
    const bsImpact = patient.blood_sugar > 200 ? 12 : 8;
    riskScore += bsImpact;
    factors.push({ feature: 'Blood Sugar', impact: bsImpact });
  }

  if (patient.cholesterol > 240) {
    const cholImpact = Math.min((patient.cholesterol - 240) * 0.05, 10);
    riskScore += cholImpact;
    factors.push({ feature: 'Cholesterol', impact: cholImpact });
  }

  if (patient.bmi >= 30) {
    const bmiImpact = patient.bmi >= 35 ? 10 : 7;
    riskScore += bmiImpact;
    factors.push({ feature: 'BMI (Obesity)', impact: bmiImpact });
  } else if (patient.bmi >= 25) {
    riskScore += 4;
    factors.push({ feature: 'BMI (Overweight)', impact: 4 });
  }

  if (patient.smoking) {
    riskScore += 12;
    factors.push({ feature: 'Smoking', impact: 12 });
  }

  if (patient.diabetes) {
    riskScore += 15;
    factors.push({ feature: 'Diabetes', impact: 15 });
  }

  if (patient.hypertension) {
    riskScore += 10;
    factors.push({ feature: 'Hypertension', impact: 10 });
  }

  riskScore = Math.min(Math.round(riskScore * 10) / 10, 100);

  factors.sort((a, b) => b.impact - a.impact);
  const topFactors = factors.slice(0, 3);

  let riskCategory: 'Low' | 'Medium' | 'High';
  if (riskScore >= 60) {
    riskCategory = 'High';
  } else if (riskScore >= 30) {
    riskCategory = 'Medium';
  } else {
    riskCategory = 'Low';
  }

  return {
    riskScore,
    riskCategory,
    contributingFactors: topFactors,
  };
}

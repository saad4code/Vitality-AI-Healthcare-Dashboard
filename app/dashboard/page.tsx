'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Users, Activity, AlertTriangle, TrendingUp, FileUp, Eye } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

export default function DashboardPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalPredictions: 0,
    highRiskPatients: 0,
    recentPatients: [] as any[],
    riskDistribution: { low: 0, medium: 0, high: 0 },
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // wait for auth to finish initializing
    if (authLoading) {
      console.log('Auth loading...');
      return;
    }

    // if there's no profile after auth init, redirect to login
    if (!profile) {
      console.log('No profile found, redirecting to login');
      router.push('/auth/login');
      return;
    }

    console.log('Profile loaded:', profile);

    if (profile.role === 'admin') {
      // send admins to admin dashboard
      console.log('Admin detected, redirecting to admin dashboard');
      router.push('/dashboard/admin');
      return;
    }

    if (profile.role === 'clinician') {
      console.log('Clinician detected, fetching stats');
      fetchClinicianStats();
    }
  }, [profile, authLoading, router]);

  const fetchClinicianStats = async () => {
    setLoading(true);
    try {
      const { count: patientsCount } = await supabase
        .from('patients')
        .select('*', { count: 'exact', head: true })
        .eq('clinician_id', profile?.id);

      const { count: predictionsCount } = await supabase
        .from('risk_predictions')
        .select('*', { count: 'exact', head: true })
        .eq('clinician_id', profile?.id);

      const { count: highRiskCount } = await supabase
        .from('risk_predictions')
        .select('*', { count: 'exact', head: true })
        .eq('clinician_id', profile?.id)
        .eq('risk_category', 'High');

      const { data: recentPatientsData } = await supabase
        .from('patients')
        .select('*')
        .eq('clinician_id', profile?.id)
        .order('uploaded_at', { ascending: false })
        .limit(5);

      const { count: lowRiskCount } = await supabase
        .from('risk_predictions')
        .select('*', { count: 'exact', head: true })
        .eq('clinician_id', profile?.id)
        .eq('risk_category', 'Low');

      const { count: mediumRiskCount } = await supabase
        .from('risk_predictions')
        .select('*', { count: 'exact', head: true })
        .eq('clinician_id', profile?.id)
        .eq('risk_category', 'Medium');

      setStats({
        totalPatients: patientsCount || 0,
        totalPredictions: predictionsCount || 0,
        highRiskPatients: highRiskCount || 0,
        recentPatients: recentPatientsData || [],
        riskDistribution: {
          low: lowRiskCount || 0,
          medium: mediumRiskCount || 0,
          high: highRiskCount || 0,
        },
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-gray-600">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome back, {profile?.full_name}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Patients</CardTitle>
            <Users className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalPatients}</div>
            <p className="text-xs text-gray-500 mt-1">Patients under your care</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Risk Assessments</CardTitle>
            <TrendingUp className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalPredictions}</div>
            <p className="text-xs text-gray-500 mt-1">Total predictions generated</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">High Risk Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.highRiskPatients}</div>
            <p className="text-xs text-gray-500 mt-1">Patients requiring attention</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Risk Distribution</CardTitle>
            <CardDescription>Patient risk categories</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.totalPredictions === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p className="text-sm">No risk assessments yet</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Low Risk', value: stats.riskDistribution.low },
                      { name: 'Medium Risk', value: stats.riskDistribution.medium },
                      { name: 'High Risk', value: stats.riskDistribution.high },
                    ]}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    <Cell fill="#22c55e" />
                    <Cell fill="#eab308" />
                    <Cell fill="#ef4444" />
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>


        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and shortcuts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/dashboard/upload">
              <Button className="w-full justify-start" variant="outline">
                <FileUp className="h-4 w-4 mr-2" />
                Upload Patient Data
              </Button>
            </Link>
            <Link href="/dashboard/patients">
              <Button className="w-full justify-start" variant="outline">
                <Users className="h-4 w-4 mr-2" />
                View All Patients
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Patients</CardTitle>
            <CardDescription>Recently uploaded patient records</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.recentPatients.length === 0 ? (
              <p className="text-sm text-gray-500">No patients uploaded yet</p>
            ) : (
              <div className="space-y-3">
                {stats.recentPatients.map((patient) => (
                  <div key={patient.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-sm">{patient.full_name}</p>
                      <p className="text-xs text-gray-500">
                        {patient.age} years, {patient.gender}
                      </p>
                    </div>
                    <Link href={`/dashboard/patients/${patient.id}`}>
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

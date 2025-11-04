'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { FileUp, CheckCircle, XCircle, Download } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function UploadPage() {
  const { profile } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<any[]>([]);
  const [uploadResult, setUploadResult] = useState<{ success: number; failed: number } | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith('.csv')) {
      toast({
        title: 'Invalid file',
        description: 'Please upload a CSV file',
        variant: 'destructive',
      });
      return;
    }

    setFile(selectedFile);
    setUploadResult(null);

    const text = await selectedFile.text();
    const rows = text.split('\n').map((row) => row.split(',').map((cell) => cell.trim()));
    const headers = rows[0];
    const data = rows.slice(1, 6).filter((row) => row.length === headers.length && row[0]);

    const previewData = data.map((row) => {
      const obj: any = {};
      headers.forEach((header, index) => {
        obj[header] = row[index];
      });
      return obj;
    });

    setPreview(previewData);
  };

  const handleUpload = async () => {
    if (!file || !profile) return;

    setUploading(true);
    try {
      const text = await file.text();
      const rows = text.split('\n').map((row) => row.split(',').map((cell) => cell.trim()));
      const headers = rows[0];
      const dataRows = rows.slice(1).filter((row) => row.length === headers.length && row[0]);

      let successCount = 0;
      let failedCount = 0;

      for (const row of dataRows) {
        try {
          const patientData: any = {
            clinician_id: profile.id,
          };

          headers.forEach((header, index) => {
            const value = row[index];
            const normalizedHeader = header.toLowerCase().replace(/\s+/g, '_');

            if (normalizedHeader === 'patient_id' || normalizedHeader === 'id') {
              patientData.patient_id = value;
            } else if (normalizedHeader === 'name' || normalizedHeader === 'full_name') {
              patientData.full_name = value;
            } else if (normalizedHeader === 'age') {
              patientData.age = parseInt(value);
            } else if (normalizedHeader === 'gender' || normalizedHeader === 'sex') {
              patientData.gender = value;
            } else if (normalizedHeader === 'blood_pressure_systolic' || normalizedHeader === 'systolic' || normalizedHeader === 'bp_systolic') {
              patientData.blood_pressure_systolic = parseInt(value);
            } else if (normalizedHeader === 'blood_pressure_diastolic' || normalizedHeader === 'diastolic' || normalizedHeader === 'bp_diastolic') {
              patientData.blood_pressure_diastolic = parseInt(value);
            } else if (normalizedHeader === 'heart_rate' || normalizedHeader === 'pulse') {
              patientData.heart_rate = parseInt(value);
            } else if (normalizedHeader === 'temperature' || normalizedHeader === 'temp') {
              patientData.temperature = parseFloat(value);
            } else if (normalizedHeader === 'blood_sugar' || normalizedHeader === 'glucose') {
              patientData.blood_sugar = parseFloat(value);
            } else if (normalizedHeader === 'cholesterol') {
              patientData.cholesterol = parseFloat(value);
            } else if (normalizedHeader === 'bmi') {
              patientData.bmi = parseFloat(value);
            } else if (normalizedHeader === 'smoking') {
              patientData.smoking = value.toLowerCase() === 'true' || value === '1' || value.toLowerCase() === 'yes';
            } else if (normalizedHeader === 'diabetes') {
              patientData.diabetes = value.toLowerCase() === 'true' || value === '1' || value.toLowerCase() === 'yes';
            } else if (normalizedHeader === 'hypertension') {
              patientData.hypertension = value.toLowerCase() === 'true' || value === '1' || value.toLowerCase() === 'yes';
            }
          });

          const { error } = await supabase.from('patients').insert(patientData);

          if (error) {
            console.error('Error inserting patient:', error);
            failedCount++;
          } else {
            successCount++;
          }
        } catch (error) {
          console.error('Error processing row:', error);
          failedCount++;
        }
      }

      setUploadResult({ success: successCount, failed: failedCount });

      toast({
        title: 'Upload complete',
        description: `Successfully uploaded ${successCount} patients. ${failedCount} failed.`,
      });

      if (successCount > 0) {
        setTimeout(() => {
          router.push('/dashboard/patients');
        }, 2000);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to upload file',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const downloadTemplate = () => {
    const template = `patient_id,full_name,age,gender,blood_pressure_systolic,blood_pressure_diastolic,heart_rate,temperature,blood_sugar,cholesterol,bmi,smoking,diabetes,hypertension
P001,John Doe,45,Male,140,90,75,98.6,110,200,28.5,false,false,true
P002,Jane Smith,62,Female,160,95,82,99.1,145,240,31.2,true,true,true
P003,Mike Johnson,38,Male,120,80,68,98.4,95,180,24.8,false,false,false`;

    const blob = new Blob([template], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'patient_data_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Upload Patient Data</h1>
        <p className="text-gray-600 mt-2">Import patient records from CSV file</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Upload CSV File</CardTitle>
              <CardDescription>
                Upload a CSV file containing patient data. Download the template for the correct format.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="file">Select CSV File</Label>
                <Input
                  id="file"
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  disabled={uploading}
                />
              </div>

              {uploadResult && (
                <div className="p-4 bg-gray-50 rounded-lg space-y-2">
                  <div className="flex items-center space-x-2 text-green-700">
                    <CheckCircle className="h-5 w-5" />
                    <span className="font-medium">{uploadResult.success} patients uploaded successfully</span>
                  </div>
                  {uploadResult.failed > 0 && (
                    <div className="flex items-center space-x-2 text-red-700">
                      <XCircle className="h-5 w-5" />
                      <span className="font-medium">{uploadResult.failed} patients failed to upload</span>
                    </div>
                  )}
                </div>
              )}

              {preview.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium mb-2">Preview (first 5 rows)</h3>
                  <div className="border rounded-lg overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {Object.keys(preview[0]).slice(0, 6).map((key) => (
                            <TableHead key={key}>{key}</TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {preview.map((row, index) => (
                          <TableRow key={index}>
                            {Object.values(row).slice(0, 6).map((value: any, i) => (
                              <TableCell key={i}>{value}</TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              <Button
                onClick={handleUpload}
                disabled={!file || uploading}
                className="w-full"
              >
                <FileUp className="h-4 w-4 mr-2" />
                {uploading ? 'Uploading...' : 'Upload Patients'}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>CSV Template</CardTitle>
              <CardDescription>Download the template with required fields</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-sm space-y-2">
                <p className="font-medium">Required fields:</p>
                <ul className="list-disc list-inside space-y-1 text-gray-600">
                  <li>patient_id</li>
                  <li>full_name</li>
                  <li>age</li>
                  <li>gender</li>
                  <li>blood_pressure_systolic</li>
                  <li>blood_pressure_diastolic</li>
                  <li>heart_rate</li>
                  <li>temperature</li>
                  <li>blood_sugar</li>
                  <li>cholesterol</li>
                  <li>bmi</li>
                  <li>smoking</li>
                  <li>diabetes</li>
                  <li>hypertension</li>
                </ul>
              </div>
              <Button variant="outline" onClick={downloadTemplate} className="w-full">
                <Download className="h-4 w-4 mr-2" />
                Download Template
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

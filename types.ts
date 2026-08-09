import React from 'react';

export type UserRole = 'worker' | 'doctor';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  phone: string;
  password?: string;
}

export interface HealthRecordEntry {
  id: string;
  date: string;
  type: 'Diagnosis' | 'Vaccination' | 'Screening' | 'Report' | 'Note';
  details: string;
  doctor: string; // Doctor's name
  fileUrl?: string; // For uploaded report files
}

export interface Appointment {
  id: string;
  workerId: string;
  workerName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  time: string;
  symptoms: string;
  status: 'pending' | 'approved' | 'declined' | 'completed' | 'cancelled';
}

export interface Worker extends User {
  role: 'worker';
  aadhar: string;
  workplace: string;
  allergies: string[];
  healthRecords: HealthRecordEntry[];
}

export interface Doctor extends User {
  role: 'doctor';
  licenseNo: string;
  qualification: string;
  hospital: string;
  specialty: string;
  availability: {
    [day: string]: { start: string; end: string } | null;
  };
  availabilityOverrides?: {
    [date: string]: { start: string; end: string } | null; // Key is 'YYYY-MM-DD'
  };
  certificationUrls?: string[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface DoctorAnalytics {
    totalPatients: number;
    appointmentsThisMonth: number;
    recoveryRate: number;
    highRiskPatients: number;
}

export interface EmergencyAlert {
  id: string;
  workerId: string;
  workerName: string;
  doctorId: string;
  doctorName: string;
  location?: { latitude: number; longitude: number };
  timestamp: string;
  status: 'active' | 'resolved';
}
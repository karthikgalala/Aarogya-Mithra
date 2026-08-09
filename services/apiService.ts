import type { User, UserRole, Worker, Doctor, Appointment, DoctorAnalytics, HealthRecordEntry, EmergencyAlert } from '../types';
import { db } from '../server/db';

// --- API SERVICE (SIMULATION) ---

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const apiService = {
  login: async (credentials: { identifier: string; password; role: UserRole }): Promise<User | null> => {
    await delay(500);
    const { identifier, password, role } = credentials;
    if (role === 'worker') {
      const worker = db.workers.find(w => w.phone === identifier && w.password === password);
      if (worker) return { ...worker };
    } else {
      const doctor = db.doctors.find(d => (d.licenseNo === identifier || d.phone === identifier) && d.password === password);
      if (doctor) return { ...doctor };
    }
    return null;
  },

  registerWorker: async (data: Omit<Worker, 'id' | 'role' | 'healthRecords' | 'allergies'>): Promise<Worker> => {
      await delay(1000);
      if (db.workers.some(w => w.phone === data.phone)) {
          throw new Error('A worker with this phone number already exists.');
      }
      const newUser: Worker = {
          ...data,
          id: `w${db.workers.length + 1}`,
          role: 'worker',
          healthRecords: [],
          allergies: [],
      };
      db.workers.push(newUser);
      return { ...newUser };
  },

  registerDoctor: async (data: FormData): Promise<Doctor> => {
    await delay(1000);
    const licenseNo = data.get('licenseNo') as string;
    if (db.doctors.some(d => d.licenseNo === licenseNo)) {
        throw new Error('A doctor with this license number already exists.');
    }
    const newUser: Doctor = {
        id: `d${db.doctors.length + 1}`,
        name: data.get('name') as string,
        phone: data.get('phone') as string,
        role: 'doctor',
        licenseNo,
        qualification: data.get('qualification') as string,
        hospital: data.get('hospital') as string,
        specialty: 'General Physician', // default
        availability: {},
        password: data.get('password') as string,
        certificationUrls: [],
    };
    db.doctors.push(newUser);
    return { ...newUser };
  },
  
  getWorkerDetails: async (id: string): Promise<Worker | null> => {
      await delay(300);
      const worker = db.workers.find(w => w.id === id);
      return worker ? { ...worker } : null;
  },

  getAvailableDoctors: async (specialty?: string): Promise<Doctor[]> => {
      await delay(400);
      if (specialty && specialty !== 'Any') {
          return db.doctors.filter(d => d.specialty.toLowerCase() === specialty.toLowerCase());
      }
      return [...db.doctors];
  },

  requestAppointment: async (data: Omit<Appointment, 'id' | 'status' | 'workerName' | 'doctorName'>): Promise<Appointment> => {
      await delay(600);
      const worker = db.workers.find(w => w.id === data.workerId);
      const doctor = db.doctors.find(d => d.id === data.doctorId);
      if(!worker || !doctor) throw new Error("Worker or Doctor not found");

      const newAppointment: Appointment = {
          ...data,
          id: `apt${db.appointments.length + 1}`,
          status: 'pending',
          workerName: worker.name,
          doctorName: doctor.name,
      };
      db.appointments.push(newAppointment);
      return newAppointment;
  },
    
  autoMatchAndBookAppointment: async (workerId: string, symptoms: string, specialty: string): Promise<Appointment> => {
    await delay(1500); // Simulate complex matching logic
    const relevantDoctors = db.doctors.filter(d => d.specialty === specialty);
    if (relevantDoctors.length === 0) {
        throw new Error(`No doctors found for the specialty: ${specialty}. Please try manual booking.`);
    }

    // This is a simplified scheduler. A real one would be much more complex.
    // It finds the first available doctor in the next 7 days.
    const today = new Date();
    for (let i = 0; i < 7; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() + i);
        const dayOfWeek = checkDate.toLocaleString('en-US', { weekday: 'long' }).toLowerCase();

        for (const doctor of relevantDoctors) {
            const dayAvailability = doctor.availability[dayOfWeek];
            if (dayAvailability) {
                // In a real app, you'd check for conflicts. Here we just book the first slot.
                const worker = db.workers.find(w => w.id === workerId)!;
                const newAppointment: Appointment = {
                    id: `apt${db.appointments.length + 1}`,
                    workerId,
                    workerName: worker.name,
                    doctorId: doctor.id,
                    doctorName: doctor.name,
                    date: checkDate.toISOString().split('T')[0],
                    time: dayAvailability.start,
                    symptoms,
                    status: 'pending',
                };
                db.appointments.push(newAppointment);
                return newAppointment;
            }
        }
    }
    
    throw new Error(`Could not find an available appointment slot for ${specialty} in the next 7 days.`);
  },

  getAppointmentsForWorker: async(workerId: string): Promise<Appointment[]> => {
      await delay(300);
      return db.appointments.filter(a => a.workerId === workerId).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },
    
  cancelAppointment: async(appointmentId: string): Promise<Appointment> => {
      await delay(300);
      const appointment = db.appointments.find(a => a.id === appointmentId);
      if (!appointment) throw new Error("Appointment not found");
      if (appointment.status !== 'pending' && appointment.status !== 'approved') {
          throw new Error(`Cannot cancel a ${appointment.status} appointment.`);
      }
      appointment.status = 'cancelled';
      return { ...appointment };
  },
    
  uploadHealthReport: async (workerId: string, file: File): Promise<HealthRecordEntry> => {
      await delay(1000);
      const worker = db.workers.find(w => w.id === workerId);
      if (!worker) throw new Error("Worker not found");

      const newRecord: HealthRecordEntry = {
          id: `hr${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          type: 'Report',
          details: file.name,
          doctor: 'Self Uploaded',
          fileUrl: `/uploads/reports/${Date.now()}-${file.name}` // Mock URL
      };
      worker.healthRecords.unshift(newRecord);
      return newRecord;
  },

  getAppointmentsForDoctor: async(doctorId: string): Promise<Appointment[]> => {
      await delay(300);
      return db.appointments.filter(a => a.doctorId === doctorId);
  },
  
  updateAppointmentStatus: async (id: string, status: 'approved' | 'declined' | 'completed'): Promise<Appointment> => {
      await delay(200);
      const appointment = db.appointments.find(a => a.id === id);
      if (!appointment) throw new Error('Appointment not found');
      appointment.status = status;
      return { ...appointment };
  },

  getPatientsForDoctor: async (doctorId: string): Promise<Worker[]> => {
    await delay(500);
    const patientIds = new Set(db.appointments.filter(a => a.doctorId === doctorId).map(a => a.workerId));
    return db.workers.filter(w => patientIds.has(w.id));
  },

  getDoctorAnalytics: async (doctorId: string): Promise<DoctorAnalytics> => {
      await delay(800);
      const appointments = db.appointments.filter(a => a.doctorId === doctorId);
      const patientIds = new Set(appointments.map(a => a.workerId));
      const completed = appointments.filter(a => a.status === 'completed').length;
      return {
          totalPatients: patientIds.size,
          appointmentsThisMonth: appointments.filter(a => new Date(a.date).getMonth() === new Date().getMonth()).length,
          recoveryRate: appointments.length > 0 ? Math.round((completed / appointments.length) * 100) : 0,
          highRiskPatients: Math.floor(patientIds.size / 5), // Dummy data
      };
  },

  updateDoctorProfile: async (id: string, formData: FormData): Promise<Doctor> => {
    await delay(400);
    const index = db.doctors.findIndex(d => d.id === id);
    if (index === -1) throw new Error('Doctor not found');

    const doctorToUpdate = { ...db.doctors[index] };

    doctorToUpdate.name = formData.get('name') as string || doctorToUpdate.name;
    doctorToUpdate.phone = formData.get('phone') as string || doctorToUpdate.phone;
    doctorToUpdate.specialty = formData.get('specialty') as string || doctorToUpdate.specialty;
    doctorToUpdate.hospital = formData.get('hospital') as string || doctorToUpdate.hospital;
    
    // Update availability
    const newAvailability = { ...doctorToUpdate.availability };
    Object.keys(newAvailability).forEach(day => {
        const start = formData.get(`${day}-start`) as string;
        const end = formData.get(`${day}-end`) as string;
        const isAvailable = formData.get(`${day}-active`) === 'on';
        if(isAvailable && start && end) {
            newAvailability[day] = { start, end };
        } else {
            newAvailability[day] = null;
        }
    });
    doctorToUpdate.availability = newAvailability;

    // Update overrides
    const overridesString = formData.get('availabilityOverrides') as string;
    if (overridesString) {
        doctorToUpdate.availabilityOverrides = JSON.parse(overridesString);
    }

    const newFile = formData.get('certificationFile') as File | null;
    if (newFile) {
        const mockFileUrl = `/uploads/docs/${Date.now()}-${newFile.name}`;
        if (!doctorToUpdate.certificationUrls) {
            doctorToUpdate.certificationUrls = [];
        }
        doctorToUpdate.certificationUrls.push(mockFileUrl);
    }
    
    db.doctors[index] = doctorToUpdate;
    return { ...db.doctors[index] };
  },

  addHealthRecord: async (data: { workerId: string; type: HealthRecordEntry['type']; date: string; details: string; doctor: string }): Promise<HealthRecordEntry> => {
      await delay(500);
      const worker = db.workers.find(w => w.id === data.workerId);
      if (!worker) throw new Error("Worker not found");

      const newRecord: HealthRecordEntry = {
          id: `hr${Date.now()}`,
          date: data.date,
          type: data.type,
          details: data.details,
          doctor: data.doctor,
      };

      worker.healthRecords.unshift(newRecord); // Add to the beginning of the array
      return newRecord;
  },

  uploadDoctorReport: async (data: { doctorId: string; workerId: string; description: string; file: File }): Promise<HealthRecordEntry> => {
    await delay(1200);
    const worker = db.workers.find(w => w.id === data.workerId);
    const doctor = db.doctors.find(d => d.id === data.doctorId);
    if (!worker || !doctor) throw new Error("Worker or Doctor not found");

    const newRecord: HealthRecordEntry = {
      id: `hr${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      type: 'Report',
      details: data.description,
      doctor: doctor.name,
      fileUrl: `/uploads/reports/${Date.now()}-${data.file.name}`, // Mock URL
    };
    worker.healthRecords.unshift(newRecord);
    return newRecord;
  },
  
  createEmergencyAlert: async (workerId: string, location?: { latitude: number; longitude: number }): Promise<EmergencyAlert> => {
      await delay(700);
      const worker = db.workers.find(w => w.id === workerId);
      if (!worker) throw new Error("Worker not found");

      let targetDoctor: Doctor | undefined;

      // Find the worker's most recent completed or approved appointment to get the last doctor
      const workerAppointments = db.appointments
        .filter(a => a.workerId === workerId && (a.status === 'completed' || a.status === 'approved'))
        .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      if (workerAppointments.length > 0) {
          targetDoctor = db.doctors.find(d => d.id === workerAppointments[0].doctorId);
      }

      // If no last doctor is found (e.g., no prior appointments), assign a random doctor
      if (!targetDoctor) {
          if (db.doctors.length > 0) {
              const randomIndex = Math.floor(Math.random() * db.doctors.length);
              targetDoctor = db.doctors[randomIndex];
          }
      }

      if (!targetDoctor) {
          throw new Error("No doctors available to handle the emergency.");
      }
      
      const newAlert: EmergencyAlert = {
        id: `em${Date.now()}`,
        workerId: worker.id,
        workerName: worker.name,
        doctorId: targetDoctor.id,
        doctorName: targetDoctor.name,
        location,
        timestamp: new Date().toISOString(),
        status: 'active',
      };
      db.emergencyAlerts.push(newAlert);
      return newAlert;
  },

  getEmergencyAlerts: async (doctorId: string): Promise<EmergencyAlert[]> => {
      await delay(200);
      // Return active alerts assigned specifically to the requesting doctor.
      return db.emergencyAlerts
        .filter(a => a.status === 'active' && a.doctorId === doctorId)
        .sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  resolveEmergencyAlert: async (alertId: string): Promise<EmergencyAlert> => {
      await delay(300);
      const alert = db.emergencyAlerts.find(a => a.id === alertId);
      if (!alert) throw new Error("Alert not found");
      alert.status = 'resolved';
      return { ...alert };
  },
};
import React, { useState, useEffect, useMemo } from 'react';
import type { Doctor, Worker, Appointment, DoctorAnalytics, HealthRecordEntry, EmergencyAlert } from '../types';
import { apiService } from '../services/apiService';
import PatientInfo from './PatientInfo';
import HealthRecord from './HealthRecord';
import { useLanguage } from '../contexts/LanguageContext';
import type { TranslationKey } from '../translations';

// --- Reusable UI Components ---
const TabButton: React.FC<{ active: boolean, onClick: () => void, children: React.ReactNode }> = ({ active, onClick, children }) => (
    <button
      onClick={onClick}
      className={`flex items-center space-x-2 rounded-t-lg px-4 py-2 text-sm font-medium transition-colors ${
        active
          ? 'border-b-2 border-primary text-primary bg-blue-50'
          : 'text-gray-500 hover:text-gray-700'
      }`}
    >
      {children}
    </button>
);

const Toast: React.FC<{ message: string; type: 'success' | 'error' | 'info'}> = ({ message, type }) => {
    const colors = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        info: 'bg-blue-500',
    };
    return (
        <div className={`fixed top-5 right-5 z-[100] rounded-md px-4 py-2 text-white shadow-lg ${colors[type]}`}>
            {message}
        </div>
    );
};

// --- Main Doctor Dashboard Component ---
const DoctorDashboard: React.FC<{ user: Doctor }> = ({ user }) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('appointments');
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<Worker | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  
  const handleViewDetails = async (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setIsLoadingDetails(true);
    try {
      const patientDetails = await apiService.getWorkerDetails(appointment.workerId);
      setSelectedPatient(patientDetails);
    } catch (error) {
      console.error("Failed to fetch patient details", error);
      setSelectedPatient(null);
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleCloseDetails = () => {
    setSelectedAppointment(null);
    setSelectedPatient(null);
  };
  
  const handlePatientUpdate = (updatedPatient: Worker) => {
    setSelectedPatient(updatedPatient);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'appointments': return <AppointmentsTab doctor={user} onViewDetails={handleViewDetails} />;
      case 'patients': return <PatientsTab doctor={user} />;
      case 'reports': return <ReportsTab doctor={user} />;
      case 'emergency': return <EmergencyAlertsTab doctor={user} />;
      case 'analysis': return <AnalysisTab doctor={user} />;
      case 'profile': return <ProfileTab doctor={user} />;
      default: return null;
    }
  };

  return (
    <div className="mx-auto max-w-7xl">
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex flex-wrap space-x-4" aria-label="Tabs">
          <TabButton active={activeTab === 'appointments'} onClick={() => setActiveTab('appointments')}><span>📅</span><span>{t('dd_tab_appointments')}</span></TabButton>
          <TabButton active={activeTab === 'patients'} onClick={() => setActiveTab('patients')}><span>👥</span><span>{t('dd_tab_patients')}</span></TabButton>
          <TabButton active={activeTab === 'reports'} onClick={() => setActiveTab('reports')}><span>📄</span><span>{t('dd_tab_reports')}</span></TabButton>
          <TabButton active={activeTab === 'emergency'} onClick={() => setActiveTab('emergency')}><span>🚨</span><span>{t('dd_tab_emergency')}</span></TabButton>
          <TabButton active={activeTab === 'analysis'} onClick={() => setActiveTab('analysis')}><span>📊</span><span>{t('dd_tab_analysis')}</span></TabButton>
          <TabButton active={activeTab === 'profile'} onClick={() => setActiveTab('profile')}><span>👤</span><span>{t('dd_tab_profile')}</span></TabButton>
        </nav>
      </div>
      <div className="mt-6">{renderTabContent()}</div>
      {selectedAppointment && (
        <AppointmentDetailModal 
          appointment={selectedAppointment}
          patient={selectedPatient}
          isLoading={isLoadingDetails}
          onClose={handleCloseDetails}
          onPatientUpdate={handlePatientUpdate}
          doctor={user}
        />
      )}
    </div>
  );
};

// --- Tabs Implementation ---

const AppointmentsTab: React.FC<{ doctor: Doctor, onViewDetails: (appointment: Appointment) => void }> = ({ doctor, onViewDetails }) => {
    const { t } = useLanguage();
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    
    useEffect(() => {
        apiService.getAppointmentsForDoctor(doctor.id).then(setAppointments);
    }, [doctor.id]);
    
    const handleStatusUpdate = async (id: string, status: 'approved' | 'declined' | 'completed') => {
        const updated = await apiService.updateAppointmentStatus(id, status);
        setAppointments(prev => prev.map(a => a.id === id ? updated : a));
    };

    const pending = appointments.filter(a => a.status === 'pending');
    const upcoming = appointments.filter(a => a.status === 'approved');

    return (
        <div className="space-y-8">
            <div className="rounded-lg border bg-surface p-6 shadow-sm">
                <h3 className="text-xl font-bold">{t('dd_appointments_pending')} ({pending.length})</h3>
                <div className="mt-4 space-y-3">
                    {pending.length > 0 ? pending.map(apt => (
                        <div key={apt.id} className="rounded-lg border bg-yellow-50 p-4">
                           <div className="flex flex-col sm:flex-row justify-between sm:items-start">
                                <div>
                                    <p><strong>{t('dd_appointments_patient')}:</strong> {apt.workerName}</p>
                                    <p><strong>{t('dd_appointments_time')}:</strong> {apt.date} @ {apt.time}</p>
                                    <p className="max-w-md"><strong>{t('dd_appointments_symptoms')}:</strong> {apt.symptoms}</p>
                                </div>
                                <div className="mt-2 sm:mt-0 sm:text-right flex-shrink-0">
                                    <button onClick={() => onViewDetails(apt)} className="text-sm font-medium text-blue-600 hover:underline">
                                        {t('dd_appointments_viewDetails')}
                                    </button>
                                </div>
                            </div>
                            <div className="mt-3 border-t pt-3 space-x-2">
                                <button onClick={() => handleStatusUpdate(apt.id, 'approved')} className="rounded bg-green-500 px-3 py-1 text-sm text-white hover:bg-green-600">{t('dd_appointments_approve')}</button>
                                <button onClick={() => handleStatusUpdate(apt.id, 'declined')} className="rounded bg-red-500 px-3 py-1 text-sm text-white hover:bg-red-600">{t('dd_appointments_decline')}</button>
                            </div>
                        </div>
                    )) : <p>{t('dd_appointments_noPending')}</p>}
                </div>
            </div>
            
            <div className="rounded-lg border bg-surface p-6 shadow-sm">
                <h3 className="text-xl font-bold">{t('dd_appointments_upcoming')} ({upcoming.length})</h3>
                <div className="mt-4 space-y-3">
                    {upcoming.length > 0 ? upcoming.map(apt => (
                         <div key={apt.id} className="rounded-lg border bg-blue-50 p-4">
                           <div className="flex flex-col sm:flex-row justify-between sm:items-start">
                                <div>
                                    <p><strong>{t('dd_appointments_patient')}:</strong> {apt.workerName}</p>
                                    <p><strong>{t('dd_appointments_time')}:</strong> {apt.date} @ {apt.time}</p>
                                    <p className="max-w-md"><strong>{t('dd_appointments_symptoms')}:</strong> {apt.symptoms}</p>
                                </div>
                                <div className="mt-2 sm:mt-0 sm:text-right flex-shrink-0">
                                    <button onClick={() => onViewDetails(apt)} className="text-sm font-medium text-blue-600 hover:underline">
                                        {t('dd_appointments_viewDetails')}
                                    </button>
                                </div>
                            </div>
                            <div className="mt-3 border-t pt-3">
                                <button onClick={() => handleStatusUpdate(apt.id, 'completed')} className="rounded bg-gray-500 px-3 py-1 text-sm text-white hover:bg-gray-600">{t('dd_appointments_markCompleted')}</button>
                            </div>
                        </div>
                    )) : <p>{t('dd_appointments_noUpcoming')}</p>}
                </div>
            </div>
        </div>
    );
};

const PatientsTab: React.FC<{ doctor: Doctor }> = ({ doctor }) => {
    const { t } = useLanguage();
    const [patients, setPatients] = useState<Worker[]>([]);
    const [filter, setFilter] = useState('');
    
    useEffect(() => {
        apiService.getPatientsForDoctor(doctor.id).then(setPatients);
    }, [doctor.id]);
    
    const filteredPatients = patients.filter(p => p.name.toLowerCase().includes(filter.toLowerCase()));

    const handleExport = () => {
        const csvContent = "data:text/csv;charset=utf-8," 
            + "ID,Name,Phone,Workplace\n"
            + filteredPatients.map(p => `${p.id},${p.name},${p.phone},"${p.workplace}"`).join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "patient_list.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
         <div className="rounded-lg border bg-surface p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center">
                <h3 className="text-xl font-bold">{t('dd_patients_title')} ({filteredPatients.length})</h3>
                <div className="flex space-x-2 mt-2 sm:mt-0">
                    <input type="text" placeholder={t('dd_patients_filter')} value={filter} onChange={e => setFilter(e.target.value)} className="rounded-md border-gray-300 shadow-sm" />
                    <button onClick={handleExport} className="rounded-md bg-secondary px-3 py-1.5 text-sm font-medium text-white hover:bg-secondary-dark">{t('dd_patients_export')}</button>
                </div>
            </div>
             <div className="mt-4 overflow-x-auto">
                 <table className="min-w-full divide-y divide-gray-200">
                     <thead className="bg-gray-50">
                         <tr>
                             <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">{t('dd_patients_table_name')}</th>
                             <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">{t('dd_patients_table_phone')}</th>
                             <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">{t('dd_patients_table_workplace')}</th>
                         </tr>
                     </thead>
                     <tbody className="divide-y divide-gray-200 bg-white">
                         {filteredPatients.map(p => (
                             <tr key={p.id}>
                                 <td className="whitespace-nowrap px-6 py-4">{p.name}</td>
                                 <td className="whitespace-nowrap px-6 py-4">{p.phone}</td>
                                 <td className="whitespace-nowrap px-6 py-4">{p.workplace}</td>
                             </tr>
                         ))}
                     </tbody>
                 </table>
             </div>
        </div>
    );
};

const ReportsTab: React.FC<{ doctor: Doctor }> = ({ doctor }) => {
    const { t } = useLanguage();
    const [patients, setPatients] = useState<Worker[]>([]);
    const [selectedWorkerId, setSelectedWorkerId] = useState('');
    const [description, setDescription] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    useEffect(() => {
        apiService.getPatientsForDoctor(doctor.id).then(setPatients);
    }, [doctor.id]);

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedWorkerId || !description || !file) {
            showToast(t('dd_reports_error_allFields'), 'error');
            return;
        }
        setLoading(true);
        try {
            await apiService.uploadDoctorReport({
                doctorId: doctor.id,
                workerId: selectedWorkerId,
                description,
                file,
            });
            showToast(t('dd_reports_success'), 'success');
            // Reset form
            setSelectedWorkerId('');
            setDescription('');
            setFile(null);
            (e.target as HTMLFormElement).reset();
        } catch (error) {
            showToast((error as Error).message || t('dd_reports_error_upload'), 'error');
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <div className="rounded-lg border bg-surface p-6 shadow-sm">
            {toast && <Toast message={toast.message} type={toast.type} />}
            <h3 className="text-xl font-bold">{t('dd_reports_title')}</h3>
            <p className="text-sm text-gray-600 mt-1">{t('dd_reports_subtitle')}</p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4 max-w-lg">
                <div>
                    <label htmlFor="patient-select" className="block text-sm font-medium text-gray-700">{t('dd_reports_selectPatient')}</label>
                    <select id="patient-select" value={selectedWorkerId} onChange={e => setSelectedWorkerId(e.target.value)} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-dark focus:ring-primary-dark sm:text-sm">
                        <option value="" disabled>{t('dd_reports_selectPatient_placeholder')}</option>
                        {patients.map(p => <option key={p.id} value={p.id}>{p.name} ({p.phone})</option>)}
                    </select>
                </div>

                <div>
                    <label htmlFor="report-description" className="block text-sm font-medium text-gray-700">{t('dd_reports_description')}</label>
                    <textarea id="report-description" rows={3} value={description} onChange={e => setDescription(e.target.value)} required placeholder={t('dd_reports_description_placeholder')} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-dark focus:ring-primary-dark sm:text-sm"></textarea>
                </div>

                <div>
                    <label htmlFor="report-file" className="block text-sm font-medium text-gray-700">{t('dd_reports_file')}</label>
                    <input id="report-file" type="file" onChange={e => setFile(e.target.files ? e.target.files[0] : null)} accept=".pdf,.jpg,.jpeg,.png" required className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100" />
                </div>

                <button type="submit" disabled={loading} className="w-full rounded-md bg-primary px-4 py-2 font-semibold text-white shadow-sm hover:bg-primary-dark disabled:bg-gray-400">
                    {loading ? t('saving') : t('dd_reports_uploadButton')}
                </button>
            </form>
        </div>
    );
};

const EmergencyAlertsTab: React.FC<{ doctor: Doctor }> = ({ doctor }) => {
    const { t } = useLanguage();
    const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchAlerts = async () => {
        try {
            const activeAlerts = await apiService.getEmergencyAlerts(doctor.id);
            setAlerts(activeAlerts);
        } catch (error) {
            console.error("Failed to fetch alerts", error);
        } finally {
            setLoading(false);
        }
    };
    
    useEffect(() => {
        fetchAlerts();
        const interval = setInterval(fetchAlerts, 10000); // Poll for new alerts every 10 seconds
        return () => clearInterval(interval);
    }, [doctor.id]);

    const handleResolve = async (alertId: string) => {
        try {
            await apiService.resolveEmergencyAlert(alertId);
            setAlerts(prev => prev.filter(a => a.id !== alertId));
        } catch (error) {
            alert((error as Error).message);
        }
    };

    return (
        <div className="rounded-lg border bg-surface p-6 shadow-sm">
            <h3 className="text-xl font-bold">{t('dd_emergency_title')}</h3>
            <p className="text-sm text-gray-600 mt-1">{t('dd_emergency_subtitle')}</p>
            {loading ? <p>{t('loading')}</p> : (
                <div className="mt-4 space-y-4">
                    {alerts.length > 0 ? alerts.map(alert => (
                        <div key={alert.id} className="rounded-lg border border-red-400 bg-red-50 p-4">
                            <div className="flex flex-col sm:flex-row justify-between sm:items-start">
                                <div>
                                    <p className="font-bold text-red-800">{t('dd_emergency_patient')}: {alert.workerName}</p>
                                    <p className="text-sm text-red-700">{t('dd_emergency_time')}: {new Date(alert.timestamp).toLocaleString()}</p>
                                    {alert.location ? (
                                        <a href={`https://www.google.com/maps?q=${alert.location.latitude},${alert.location.longitude}`} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">
                                           {t('dd_emergency_location')}
                                        </a>
                                    ) : <p className="text-sm text-red-600">{t('dd_emergency_noLocation')}</p>}
                                </div>
                                <div className="mt-3 sm:mt-0">
                                    <button onClick={() => handleResolve(alert.id)} className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-red-700">
                                        {t('dd_emergency_resolve')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )) : <p className="text-gray-500">{t('dd_emergency_noAlerts')}</p>}
                </div>
            )}
        </div>
    );
};


const AnalysisTab: React.FC<{ doctor: Doctor }> = ({ doctor }) => {
    const { t } = useLanguage();
    const [analytics, setAnalytics] = useState<DoctorAnalytics | null>(null);
    useEffect(() => {
        apiService.getDoctorAnalytics(doctor.id).then(setAnalytics);
    }, [doctor.id]);

    const stats = [
        { label: t('dd_analysis_totalPatients'), value: analytics?.totalPatients, color: 'text-blue-600' },
        { label: t('dd_analysis_monthlyAppointments'), value: analytics?.appointmentsThisMonth, color: 'text-green-600' },
        { label: t('dd_analysis_recoveryRate'), value: `${analytics?.recoveryRate || 0}%`, color: 'text-indigo-600' },
        { label: t('dd_analysis_highRisk'), value: analytics?.highRiskPatients, color: 'text-red-600' },
    ];
    
    return (
        <div className="rounded-lg border bg-surface p-6 shadow-sm">
             <h3 className="text-xl font-bold">{t('dd_analysis_title')}</h3>
             {!analytics ? <p>{t('loading')}</p> : (
                 <>
                    <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {stats.map(item => (
                            <div key={item.label} className="overflow-hidden rounded-lg bg-white p-5 shadow">
                                <p className="truncate text-sm font-medium text-gray-500">{item.label}</p>
                                <p className={`mt-1 text-3xl font-semibold ${item.color}`}>{item.value}</p>
                            </div>
                        ))}
                    </div>
                    <div className="mt-8">
                        <h4 className="font-bold">{t('dd_analysis_insights')}</h4>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600">
                            <li>{t('dd_analysis_insight1')}</li>
                            <li>{t('dd_analysis_insight2')}</li>
                        </ul>
                    </div>
                 </>
             )}
        </div>
    );
};

const ProfileTab: React.FC<{ doctor: Doctor }> = ({ doctor }) => {
    const { t } = useLanguage();
    const [formData, setFormData] = useState<Partial<Doctor>>({ ...doctor });
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        const data = new FormData(e.target as HTMLFormElement);
        try {
            const updatedDoctor = await apiService.updateDoctorProfile(doctor.id, data);
            setFormData(updatedDoctor);
            setToast({ message: t('dd_profile_saveSuccess'), type: 'success' });
        } catch (err) {
            setToast({ message: t('dd_profile_saveFail'), type: 'error' });
        } finally {
            setTimeout(() => setToast(null), 3000);
        }
    };
    
    return (
         <div className="rounded-lg border bg-surface p-6 shadow-sm">
            {toast && <Toast message={toast.message} type={toast.type} />}
            <h3 className="text-xl font-bold">{t('dd_profile_title')}</h3>
            <form onSubmit={handleSave} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                   <Input label={t('dd_profile_name')} name="name" defaultValue={formData.name} />
                   <Input label={t('dd_profile_phone')} name="phone" defaultValue={formData.phone} />
                   <Input label={t('dd_profile_specialty')} name="specialty" defaultValue={formData.specialty} />
                   <Input label={t('dd_profile_hospital')} name="hospital" defaultValue={formData.hospital} />
                </div>
                {/* Availability could be a more complex component, simplified here */}
                 <div className="border-t pt-4">
                    <h4 className="font-bold">{t('dd_profile_availability_title')}</h4>
                    <p className="text-sm text-gray-600">{t('dd_profile_recurring_desc')}</p>
                    {['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].map(day => (
                        <div key={day} className="mt-2 grid grid-cols-1 items-center gap-2 rounded border p-2 sm:grid-cols-3">
                            <div className="flex items-center">
                                <input type="checkbox" name={`${day}-active`} defaultChecked={!!formData.availability?.[day]} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
                                <label className="ml-2 block text-sm font-medium text-gray-700 capitalize">{t(`dd_profile_day_${day.slice(0, 3)}` as TranslationKey)}</label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <input type="time" name={`${day}-start`} defaultValue={formData.availability?.[day]?.start || '09:00'} className="block w-full rounded-md border-gray-300 shadow-sm sm:text-sm" />
                                <span>-</span>
                                <input type="time" name={`${day}-end`} defaultValue={formData.availability?.[day]?.end || '17:00'} className="block w-full rounded-md border-gray-300 shadow-sm sm:text-sm" />
                            </div>
                        </div>
                    ))}
                 </div>

                 <div className="border-t pt-4">
                     <h4 className="font-bold">{t('dd_profile_documents')}</h4>
                     <ul className="mt-2 text-sm">
                         {formData.certificationUrls?.length ? formData.certificationUrls.map(url => (
                             <li key={url}><a href={url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{url.split('/').pop()}</a></li>
                         )) : <li>{t('dd_profile_noDocuments')}</li>}
                     </ul>
                     <label className="mt-2 block text-sm font-medium">{t('dd_profile_uploadNew')}</label>
                     <input type="file" name="certificationFile" className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100" />
                 </div>
                
                <button type="submit" className="w-full rounded-md bg-primary py-2 font-semibold text-white">{t('dd_profile_save')}</button>
            </form>
        </div>
    );
};

const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label: string }> = ({ label, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700">{label}</label>
        <input {...props} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm" />
    </div>
);


// --- Modals and Sub-components ---

const AppointmentDetailModal: React.FC<{
    appointment: Appointment,
    patient: Worker | null,
    isLoading: boolean,
    onClose: () => void,
    onPatientUpdate: (patient: Worker) => void,
    doctor: Doctor
}> = ({ appointment, patient, isLoading, onClose, onPatientUpdate, doctor }) => {
    const { t } = useLanguage();
    const [isAddingRecord, setIsAddingRecord] = useState(false);

    const handleRecordAdded = (newRecord: HealthRecordEntry) => {
        if (patient) {
            const updatedPatient = {
                ...patient,
                healthRecords: [newRecord, ...patient.healthRecords],
            };
            onPatientUpdate(updatedPatient);
        }
        setIsAddingRecord(false);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" onClick={onClose}>
            <div className="relative w-full max-w-4xl rounded-lg bg-gray-50 shadow-xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-start justify-between border-b p-4">
                    <h2 className="text-xl font-bold text-gray-900">{t('modal_appointment_title')}</h2>
                    <button onClick={onClose} className="text-2xl font-light leading-none text-gray-500 hover:text-gray-800">&times;</button>
                </div>
                <div className="max-h-[80vh] overflow-y-auto p-6">
                    {isLoading ? <p>{t('modal_loading_patient')}</p> : 
                    !patient ? <p className="text-red-500">{t('modal_error_patient')}</p> : (
                        <div className="space-y-6">
                           <div className="rounded-lg border bg-surface p-4 shadow-sm">
                               <h3 className="mb-2 text-lg font-bold text-gray-900">{t('modal_appointment_info')}</h3>
                               <p><strong>{t('modal_appointment_dateTime')}:</strong> {appointment.date} @ {appointment.time}</p>
                               <p><strong>{t('modal_appointment_symptoms')}:</strong> {appointment.symptoms}</p>
                               <p><strong>{t('modal_appointment_status')}:</strong> <span className="font-semibold capitalize">{t(`status_${appointment.status}` as TranslationKey)}</span></p>
                           </div>
                           <PatientInfo worker={patient} />
                           
                           {isAddingRecord ? (
                               <AddHealthRecordForm 
                                   workerId={patient.id} 
                                   doctorName={doctor.name}
                                   onSave={handleRecordAdded}
                                   onCancel={() => setIsAddingRecord(false)}
                               />
                           ) : (
                               <HealthRecord records={patient.healthRecords} onAddNew={() => setIsAddingRecord(true)} />
                           )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const AddHealthRecordForm: React.FC<{ 
    workerId: string;
    doctorName: string;
    onSave: (newRecord: HealthRecordEntry) => void; 
    onCancel: () => void;
}> = ({ workerId, doctorName, onSave, onCancel }) => {
    const { t } = useLanguage();
    const [type, setType] = useState<HealthRecordEntry['type']>('Note');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [details, setDetails] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!details.trim()) {
            setError(t('hr_form_error_empty'));
            return;
        }
        setError('');
        setLoading(true);
        try {
            const newRecord = await apiService.addHealthRecord({
                workerId,
                type,
                date,
                details,
                doctor: doctorName,
            });
            onSave(newRecord);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <div className="rounded-lg border bg-surface p-6 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900">{t('hr_title')}</h3>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label htmlFor="record-type" className="block text-sm font-medium">{t('hr_form_type')}</label>
                        <select id="record-type" value={type} onChange={e => setType(e.target.value as HealthRecordEntry['type'])} className="mt-1 block w-full rounded-md border-gray-300">
                            <option value="Note">{t('hr_type_note')}</option>
                            <option value="Diagnosis">{t('hr_type_diagnosis')}</option>
                            <option value="Vaccination">{t('hr_type_vaccination')}</option>
                            <option value="Screening">{t('hr_type_screening')}</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="record-date" className="block text-sm font-medium">{t('hr_form_date')}</label>
                        <input type="date" id="record-date" value={date} onChange={e => setDate(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300"/>
                    </div>
                </div>
                <div>
                    <label htmlFor="record-details" className="block text-sm font-medium">{t('hr_form_details')}</label>
                    <textarea id="record-details" value={details} onChange={e => setDetails(e.target.value)} rows={4} className="mt-1 block w-full rounded-md border-gray-300"></textarea>
                </div>
                {error && <p className="text-sm text-red-600">{error}</p>}
                <div className="flex justify-end space-x-2">
                    <button type="button" onClick={onCancel} className="rounded-md border bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">{t('hr_form_cancel')}</button>
                    <button type="submit" disabled={loading} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark disabled:bg-gray-400">
                       {loading ? t('saving') : t('hr_form_save')}
                    </button>
                </div>
            </form>
        </div>
    );
};


export default DoctorDashboard;
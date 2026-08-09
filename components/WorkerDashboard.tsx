import React, { useState, useEffect } from 'react';
import type { Worker, Appointment, ChatMessage, Doctor, HealthRecordEntry } from '../types';
import { apiService } from '../services/apiService';
import { predictDiseaseFromSymptoms } from '../services/geminiService';
import GeminiSummary from './GeminiSummary';
import { SparklesIcon } from './icons/SparklesIcon';
import { useLanguage } from '../contexts/LanguageContext';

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

const Card: React.FC<{ title: string, children: React.ReactNode, className?: string }> = ({ title, children, className }) => (
    <div className={`rounded-lg border bg-surface p-6 shadow-sm ${className}`}>
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
        <div className="mt-4">{children}</div>
    </div>
);

const Toast: React.FC<{ message: string; type: 'success' | 'error' | 'info'}> = ({ message, type }) => {
    const colors = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        info: 'bg-blue-500',
    };
    return (
        <div className={`fixed top-5 right-5 z-50 rounded-md px-4 py-2 text-white shadow-lg ${colors[type]}`}>
            {message}
        </div>
    );
};


// --- Main Worker Dashboard Component ---
const WorkerDashboard: React.FC<{ user: Worker }> = ({ user }) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [workerData, setWorkerData] = useState<Worker | null>(null);
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  useEffect(() => {
    apiService.getWorkerDetails(user.id).then(setWorkerData);
  }, [user.id]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleEmergencyClick = () => {
    if (window.confirm(t('wd_emergency_confirm'))) {
        showToast(t('wd_emergency_sending'), 'info');
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                await apiService.createEmergencyAlert(user.id, { latitude, longitude });
                showToast(t('wd_emergency_sent'), 'success');
            },
            async (error) => {
                console.warn("Could not get location:", error.message);
                await apiService.createEmergencyAlert(user.id);
                showToast(t('wd_emergency_sent_no_location'), 'success');
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    }
  };

  if (!workerData) return <div className="text-center">{t('loading')}</div>;

  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardHomeTab worker={workerData} />;
      case 'book': return <BookAppointmentTab worker={workerData} />;
      case 'appointments': return <MyAppointmentsTab worker={workerData} />;
      case 'symptoms': return <KnowYourDiseaseTab />;
      case 'reports': return <MyReportsTab worker={workerData} onUpdate={setWorkerData} />;
      default: return null;
    }
  };

  return (
    <div className="mx-auto max-w-7xl">
       {toast && <Toast message={toast.message} type={toast.type} />}
       <div className="border-b border-gray-200">
        <nav className="-mb-px flex flex-wrap space-x-4" aria-label="Tabs">
            <TabButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')}><span>🏠</span><span>{t('wd_tab_dashboard')}</span></TabButton>
            <TabButton active={activeTab === 'book'} onClick={() => setActiveTab('book')}><span>📅</span><span>{t('wd_tab_book')}</span></TabButton>
            <TabButton active={activeTab === 'appointments'} onClick={() => setActiveTab('appointments')}><span>🗓️</span><span>{t('wd_tab_myAppointments')}</span></TabButton>
            <TabButton active={activeTab === 'symptoms'} onClick={() => setActiveTab('symptoms')}><span>🔍</span><span>{t('wd_tab_knowDisease')}</span></TabButton>
            <TabButton active={activeTab === 'reports'} onClick={() => setActiveTab('reports')}><span>📄</span><span>{t('wd_tab_myReports')}</span></TabButton>
        </nav>
      </div>
       <div className="mt-6">{renderTabContent()}</div>
      
      {isAiChatOpen && <div className="fixed bottom-4 right-4 z-50"><GeminiSummary onClose={() => setIsAiChatOpen(false)} /></div>}
      
      <div className="fixed bottom-4 right-4 z-40 flex flex-col space-y-3">
        <button onClick={handleEmergencyClick} className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition-transform hover:scale-105 hover:bg-red-700">
            <span className="text-center text-xs font-bold leading-tight animate-pulse">{t('wd_emergency_button')}</span>
        </button>
        {!isAiChatOpen && (
            <button onClick={() => setIsAiChatOpen(true)} className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-white shadow-lg transition-transform hover:scale-105 hover:bg-primary-dark">
                <SparklesIcon className="h-8 w-8" />
            </button>
        )}
      </div>
    </div>
  );
};

// --- Tabs Implementation ---

const DashboardHomeTab: React.FC<{ worker: Worker }> = ({ worker }) => {
    const { t } = useLanguage();
    return (
        <Card title={t('wd_home_welcome', { name: worker.name })}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div><p className="text-sm text-gray-500">{t('wd_home_phone')}</p><p>{worker.phone}</p></div>
                <div><p className="text-sm text-gray-500">{t('wd_home_aadhar')}</p><p>{worker.aadhar}</p></div>
                <div><p className="text-sm text-gray-500">{t('wd_home_workplace')}</p><p>{worker.workplace}</p></div>
                <div><p className="text-sm text-gray-500">{t('wd_home_allergies')}</p><p>{worker.allergies.join(', ') || t('wd_home_noAllergies')}</p></div>
            </div>
        </Card>
    );
};

const BookAppointmentTab: React.FC<{ worker: Worker }> = ({ worker }) => {
    const { t } = useLanguage();
    const [bookingMode, setBookingMode] = useState<'manual' | 'auto'>('manual');
    const [symptoms, setSymptoms] = useState('');
    const [specialty, setSpecialty] = useState('Any');
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [selectedDoctorId, setSelectedDoctorId] = useState('');
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        apiService.getAvailableDoctors(specialty).then(setDoctors);
    }, [specialty]);

    const handleBooking = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        try {
            let newAppointment;
            if (bookingMode === 'manual') {
                if (!selectedDoctorId || !date || !time) {
                    throw new Error(t('wd_book_error_fillFields'));
                }
                newAppointment = await apiService.requestAppointment({ workerId: worker.id, doctorId: selectedDoctorId, date, time, symptoms });
            } else { // Auto-match
                if (!symptoms) throw new Error(t('wd_book_error_symptoms'));
                const prediction = await predictDiseaseFromSymptoms(symptoms);
                newAppointment = await apiService.autoMatchAndBookAppointment(worker.id, symptoms, prediction.specialty);
            }
            setMessage(t('wd_book_successMsg', { doctorName: newAppointment.doctorName, date: newAppointment.date, time: newAppointment.time }));
        } catch (err) {
            setMessage((err as Error).message);
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <Card title={t('wd_book_title')}>
            <div className="flex space-x-2 rounded-lg bg-gray-200 p-1">
                <button onClick={() => setBookingMode('manual')} className={`w-full rounded-md px-3 py-1 text-sm font-medium ${bookingMode === 'manual' ? 'bg-white shadow' : ''}`}>{t('wd_book_manual')}</button>
                <button onClick={() => setBookingMode('auto')} className={`w-full rounded-md px-3 py-1 text-sm font-medium ${bookingMode === 'auto' ? 'bg-white shadow' : ''}`}>{t('wd_book_auto')}</button>
            </div>
            <form onSubmit={handleBooking} className="mt-4 space-y-4">
                <textarea value={symptoms} onChange={e => setSymptoms(e.target.value)} placeholder={t('wd_book_symptomsPlaceholder')} className="w-full rounded-md" required />
                
                {bookingMode === 'manual' && (
                    <>
                        <select value={specialty} onChange={e => setSpecialty(e.target.value)} className="w-full rounded-md">
                            <option value="Any">{t('wd_book_specialty_any')}</option>
                            <option value="General Physician">{t('wd_book_specialty_gp')}</option>
                            <option value="Cardiologist">{t('wd_book_specialty_cardio')}</option>
                            <option value="Dermatologist">{t('wd_book_specialty_derma')}</option>
                            <option value="Pediatrician">{t('wd_book_specialty_pedia')}</option>
                            <option value="Orthopedic Surgeon">{t('wd_book_specialty_ortho')}</option>
                            <option value="Neurologist">{t('wd_book_specialty_neuro')}</option>
                        </select>
                        <select value={selectedDoctorId} onChange={e => setSelectedDoctorId(e.target.value)} className="w-full rounded-md" required>
                            <option value="">{t('wd_book_selectDoctor')}</option>
                            {doctors.map(d => <option key={d.id} value={d.id}>{d.name} ({d.specialty})</option>)}
                        </select>
                        <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full rounded-md" required />
                        <input type="time" value={time} onChange={e => setTime(e.target.value)} className="w-full rounded-md" required />
                    </>
                )}

                <button type="submit" disabled={loading} className="w-full rounded-md bg-primary py-2 text-white font-semibold disabled:bg-gray-400">
                    {loading ? t('wd_book_button_loading') : (bookingMode === 'auto' ? t('wd_book_button_auto') : t('wd_book_button_manual'))}
                </button>
                {message && <p className="text-center">{message}</p>}
            </form>
        </Card>
    );
};

const MyAppointmentsTab: React.FC<{ worker: Worker }> = ({ worker }) => {
    const { t } = useLanguage();
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [message, setMessage] = useState('');

    useEffect(() => {
        apiService.getAppointmentsForWorker(worker.id).then(setAppointments);
    }, [worker.id]);

    const handleCancel = async (id: string) => {
        if(window.confirm(t('wd_myAppointments_confirmCancel'))) {
            try {
                const updated = await apiService.cancelAppointment(id);
                setAppointments(prev => prev.map(a => a.id === id ? updated : a));
                setMessage(t('wd_myAppointments_cancelSuccess'));
            } catch (err) {
                setMessage((err as Error).message);
            } finally {
                setTimeout(() => setMessage(''), 3000);
            }
        }
    };
    
    const getStatusChip = (status: Appointment['status']) => {
        const colors = {
            pending: 'bg-yellow-100 text-yellow-800',
            approved: 'bg-green-100 text-green-800',
            declined: 'bg-red-100 text-red-800',
            completed: 'bg-blue-100 text-blue-800',
            cancelled: 'bg-gray-100 text-gray-800',
        };
        const statusKey = `status_${status}` as const;
        return <span className={`rounded-full px-2 py-1 text-xs font-medium ${colors[status]}`}>{t(statusKey)}</span>
    }
    
    return (
        <Card title={t('wd_myAppointments_title')}>
            {message && <p className="mb-4 text-center text-green-600">{message}</p>}
             <div className="space-y-3">
                {appointments.length > 0 ? appointments.map(apt => (
                    <div key={apt.id} className="rounded-lg border p-4 flex flex-col sm:flex-row justify-between sm:items-center">
                        <div>
                            <p className="font-semibold">{apt.doctorName} ({apt.date} @ {apt.time})</p>
                            <p className="text-sm text-gray-600">{t('wd_myAppointments_symptoms')}: {apt.symptoms}</p>
                        </div>
                        <div className="flex items-center space-x-2 mt-2 sm:mt-0">
                            {getStatusChip(apt.status)}
                            {(apt.status === 'pending' || apt.status === 'approved') && (
                                <button onClick={() => handleCancel(apt.id)} className="text-xs text-red-600 hover:underline">{t('wd_myAppointments_cancel')}</button>
                            )}
                        </div>
                    </div>
                )) : <p>{t('wd_myAppointments_noAppointments')}</p>}
             </div>
        </Card>
    );
};

const KnowYourDiseaseTab: React.FC = () => {
    const { t } = useLanguage();
    const [symptoms, setSymptoms] = useState('');
    const [result, setResult] = useState<{ prediction: string; specialty: string} | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!symptoms.trim()) return;
        setLoading(true);
        setResult(null);
        const response = await predictDiseaseFromSymptoms(symptoms);
        setResult(response);
        setLoading(false);
    };
    
    return (
        <Card title={t('wd_know_title')}>
            <p className="text-sm text-gray-600">{t('wd_know_desc')}</p>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <textarea value={symptoms} onChange={(e) => setSymptoms(e.target.value)} placeholder={t('wd_know_placeholder')} className="w-full rounded-md" rows={3} />
                <button type="submit" disabled={loading} className="w-full rounded-md bg-primary py-2 text-white font-semibold disabled:bg-gray-400">
                   {loading ? t('wd_know_button_loading') : t('wd_know_button')}
                </button>
            </form>
            {result && (
                <div className="mt-6 rounded-lg bg-blue-50 p-4">
                    <h4 className="font-bold text-blue-800">{t('wd_know_resultTitle')}</h4>
                    <p className="mt-2 text-sm text-blue-700"><strong>{t('wd_know_possibleIssues')}:</strong> {result.prediction}</p>
                    <p className="mt-2 text-sm font-semibold text-blue-900"><strong>{t('wd_know_recSpecialty')}:</strong> {result.specialty}</p>
                    <p className="mt-4 text-xs text-gray-500"><strong>{t('wd_know_disclaimer')}</strong></p>
                </div>
            )}
        </Card>
    );
};

const MyReportsTab: React.FC<{ worker: Worker; onUpdate: (worker: Worker) => void; }> = ({ worker, onUpdate }) => {
    const { t } = useLanguage();
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) return;
        setLoading(true);
        setMessage('');
        try {
            const newRecord = await apiService.uploadHealthReport(worker.id, file);
            onUpdate({ ...worker, healthRecords: [newRecord, ...worker.healthRecords] });
            setFile(null);
            setMessage(t('wd_reports_uploadSuccess'));
        } catch (err) {
            setMessage(t('wd_reports_uploadFail'));
        } finally {
            setLoading(false);
            setTimeout(() => setMessage(''), 3000);
        }
    };
    
    return (
        <Card title={t('wd_reports_title')}>
            <form onSubmit={handleUpload} className="mb-6 flex flex-col sm:flex-row sm:items-center sm:space-x-2 space-y-2 sm:space-y-0">
                <input type="file" onChange={e => setFile(e.target.files ? e.target.files[0] : null)} className="w-full text-sm text-gray-500 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"/>
                <button type="submit" disabled={!file || loading} className="rounded-md bg-primary px-4 py-2 text-white font-semibold disabled:bg-gray-400 flex-shrink-0">
                    {loading ? t('wd_reports_uploadButton_loading') : t('wd_reports_uploadButton')}
                </button>
            </form>
            {message && <p className="text-center mb-4">{message}</p>}
            <ul className="space-y-2">
                {worker.healthRecords.filter(r => r.type === 'Report').map(rec => (
                    <li key={rec.id} className="flex justify-between items-center rounded-lg border p-3">
                        <div>
                            <p className="font-medium">{rec.details}</p>
                            <p className="text-xs text-gray-500">{rec.date} - {rec.doctor === 'Self Uploaded' ? t('wd_reports_selfUploaded') : rec.doctor}</p>
                        </div>
                        <a href={rec.fileUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">{t('wd_reports_download')}</a>
                    </li>
                ))}
            </ul>
        </Card>
    );
};

export default WorkerDashboard;

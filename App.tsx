
import React, { useState } from 'react';
import type { User, UserRole, Doctor, Worker } from './types';
import { apiService } from './services/apiService';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';

import Header from './components/Header';
import WorkerDashboard from './components/WorkerDashboard';
import DoctorDashboard from './components/DoctorDashboard';

// --- Reusable Input Component ---
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
}
const Input: React.FC<InputProps> = ({ label, id, ...props }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-gray-700">{label}</label>
    <input id={id} {...props} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm disabled:bg-gray-100" />
  </div>
);


// --- Landing Page Component ---
const LandingPage: React.FC<{ setView: (view: View) => void }> = ({ setView }) => {
    const { t } = useLanguage();
    return (
        <div className="flex min-h-screen items-center justify-center bg-transparent">
            <div className="w-full max-w-sm transform rounded-xl bg-white/80 p-8 text-center shadow-2xl backdrop-blur-lg transition-all hover:scale-105">
                <h1 className="text-4xl font-bold text-blue-800">{t('landingTitle')}</h1>
                <p className="mt-2 text-gray-600">{t('landingSubtitle')}</p>
                <div className="mt-8 space-y-4">
                    <button onClick={() => setView('workerRegister')} className="w-full rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-3 font-semibold text-white shadow-lg transition-transform hover:scale-105">{t('landingRegisterWorker')}</button>
                    <button onClick={() => setView('doctorRegister')} className="w-full rounded-lg bg-gradient-to-r from-pink-500 to-rose-500 px-4 py-3 font-semibold text-white shadow-lg transition-transform hover:scale-105">{t('landingRegisterDoctor')}</button>
                </div>
                <p className="mt-8 text-sm text-gray-500">{t('landingAlreadyAccount')}</p>
                <button onClick={() => setView('login')} className="mt-2 w-full rounded-lg bg-gradient-to-r from-cyan-400 to-sky-500 px-4 py-3 font-semibold text-white shadow-lg transition-transform hover:scale-105">{t('login')}</button>
            </div>
        </div>
    );
};

// --- Login Screen ---
const LoginScreen: React.FC<{ onLogin: (user: User) => void, setView: (view: View) => void }> = ({ onLogin, setView }) => {
  const { t } = useLanguage();
  const [identifier, setIdentifier] = useState(''); // phone or license
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('worker');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await apiService.login({ identifier, password, role });
      if (user) {
        onLogin(user);
      } else {
        setError(t('loginError'));
      }
    } catch (err) {
      setError((err as Error).message || 'An error occurred during login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-transparent">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-lg">
        <h2 className="mb-6 text-center text-2xl font-bold text-gray-800">{t('loginTitle')}</h2>
        <form onSubmit={handleLogin} className="space-y-4">
          <Input label={t('loginIdentifierLabel')} id="identifier" type="text" value={identifier} onChange={e => setIdentifier(e.target.value)} required />
          <Input label={t('loginPasswordLabel')} id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          <div>
            <label htmlFor="role" className="block text-sm font-medium text-gray-700">{t('loginRoleLabel')}</label>
            <select id="role" value={role} onChange={e => setRole(e.target.value as UserRole)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm">
              <option value="worker">{t('loginRoleWorker')}</option>
              <option value="doctor">{t('loginRoleDoctor')}</option>
            </select>
          </div>
          {error && <p className="text-center text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={loading} className="w-full rounded-md bg-blue-600 px-4 py-2 font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-gray-400">{loading ? t('loginButtonLoading') : t('loginButton')}</button>
        </form>
        <p className="mt-4 text-center text-sm">
          <button onClick={() => setView('landing')} className="font-medium text-blue-600 hover:underline">{t('backToHome')}</button>
        </p>
      </div>
    </div>
  );
};

// --- Worker Registration ---
const WorkerRegistration: React.FC<{ onRegister: (user: User) => void, setView: (view: View) => void }> = ({ onRegister, setView }) => {
    const { t } = useLanguage();
    const [formData, setFormData] = useState({ name: '', phone: '', aadhar: '', workplace: '', password: '', confirmPassword: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.password !== formData.confirmPassword) {
            setError(t('passwordMismatchError'));
            return;
        }
        setError('');
        setLoading(true);
        try {
            const newUser = await apiService.registerWorker(formData);
            onRegister(newUser);
        } catch (err) {
            setError((err as Error).message || t('registrationFailedError'));
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <div className="flex min-h-screen items-center justify-center bg-transparent py-12">
            <div className="w-full max-w-lg rounded-lg bg-white p-8 shadow-lg">
                <h2 className="mb-6 text-center text-2xl font-bold text-gray-800">{t('workerRegTitle')}</h2>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2"><Input label={t('fullNameLabel')} id="name" name="name" type="text" onChange={handleChange} required /></div>
                    <Input label={t('phoneLabel')} id="phone" name="phone" type="tel" onChange={handleChange} required />
                    <Input label={t('aadharLabel')} id="aadhar" name="aadhar" type="text" onChange={handleChange} required />
                    <div className="sm:col-span-2"><Input label={t('workplaceLabel')} id="workplace" name="workplace" type="text" onChange={handleChange} required /></div>
                    <Input label={t('passwordLabel')} id="password" name="password" type="password" onChange={handleChange} required />
                    <Input label={t('confirmPasswordLabel')} id="confirmPassword" name="confirmPassword" type="password"onChange={handleChange} required />
                    {error && <p className="sm:col-span-2 text-center text-sm text-red-600">{error}</p>}
                    <div className="sm:col-span-2">
                        <button type="submit" disabled={loading} className="w-full rounded-md bg-blue-600 px-4 py-2 font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-gray-400">{loading ? t('registerButtonLoading') : t('register')}</button>
                    </div>
                </form>
                 <p className="mt-4 text-center text-sm">
                    <button onClick={() => setView('landing')} className="font-medium text-blue-600 hover:underline">{t('backToHome')}</button>
                </p>
            </div>
        </div>
    );
};

// --- Doctor Registration ---
const DoctorRegistration: React.FC<{ onRegister: (user: User) => void, setView: (view: View) => void }> = ({ onRegister, setView }) => {
    const { t } = useLanguage();
    const [formData, setFormData] = useState({ name: '', phone: '', licenseNo: '', qualification: '', hospital: '', password: '', confirmPassword: '' });
    const [certificate, setCertificate] = useState<File | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setCertificate(e.target.files[0]);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.password !== formData.confirmPassword) {
            setError(t('passwordMismatchError'));
            return;
        }
        if (!certificate) {
            setError(t('certificateError'));
            return;
        }
        setError('');
        setLoading(true);
        try {
            const registrationData = new FormData();
            Object.entries(formData).forEach(([key, value]) => {
                registrationData.append(key, value as string);
            });
            registrationData.append('qualificationCert', certificate);

            const newUser = await apiService.registerDoctor(registrationData);
            onRegister(newUser);
        } catch (err) {
            setError((err as Error).message || t('registrationFailedError'));
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <div className="flex min-h-screen items-center justify-center bg-transparent py-12">
            <div className="w-full max-w-lg rounded-lg bg-white p-8 shadow-lg">
                <h2 className="mb-6 text-center text-2xl font-bold text-gray-800">{t('doctorRegTitle')}</h2>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2"><Input label={t('fullNameLabel')} id="name" name="name" type="text" onChange={handleChange} required /></div>
                    <Input label={t('phoneLabel')} id="phone" name="phone" type="tel" onChange={handleChange} required />
                    <Input label={t('licenseLabel')} id="licenseNo" name="licenseNo" type="text" onChange={handleChange} required />
                    <div className="sm:col-span-2"><Input label={t('qualificationLabel')} id="qualification" name="qualification" type="text" onChange={handleChange} required /></div>
                    <div className="sm:col-span-2"><Input label={t('hospitalLabel')} id="hospital" name="hospital" type="text" onChange={handleChange} required /></div>
                    <div className="sm:col-span-2">
                        <label htmlFor="certificate" className="block text-sm font-medium text-gray-700">{t('certificateLabel')}</label>
                        <input id="certificate" name="certificate" type="file" onChange={handleFileChange} required className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100" />
                    </div>
                    <Input label={t('passwordLabel')} id="password" name="password" type="password" onChange={handleChange} required />
                    <Input label={t('confirmPasswordLabel')} id="confirmPassword" name="confirmPassword" type="password" onChange={handleChange} required />
                    {error && <p className="sm:col-span-2 text-center text-sm text-red-600">{error}</p>}
                    <div className="sm:col-span-2">
                        <button type="submit" disabled={loading} className="w-full rounded-md bg-blue-600 px-4 py-2 font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-gray-400">{loading ? t('registerButtonLoading') : t('register')}</button>
                    </div>
                </form>
                <p className="mt-4 text-center text-sm">
                    <button onClick={() => setView('landing')} className="font-medium text-blue-600 hover:underline">{t('backToHome')}</button>
                </p>
            </div>
        </div>
    );
};


type View = 'landing' | 'login' | 'workerRegister' | 'doctorRegister';

const AppContent: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<View>('landing');

  const handleLogout = () => {
    setUser(null);
    setView('landing');
  };

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
  };
  
  const handleRegister = (registeredUser: User) => {
    // Automatically log in the user after successful registration
    setUser(registeredUser);
  };

  if (!user) {
    switch(view) {
        case 'login': return <LoginScreen onLogin={handleLogin} setView={setView} />;
        case 'workerRegister': return <WorkerRegistration onRegister={handleRegister} setView={setView} />;
        case 'doctorRegister': return <DoctorRegistration onRegister={handleRegister} setView={setView} />;
        case 'landing':
        default:
            return <LandingPage setView={setView} />;
    }
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      <Header user={user} onLogout={handleLogout} />
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        {user.role === 'worker' && <WorkerDashboard user={user as Worker} />}
        {user.role === 'doctor' && <DoctorDashboard user={user as Doctor} />}
      </main>
    </div>
  );
};

const App: React.FC = () => (
  <LanguageProvider>
    <AppContent />
  </LanguageProvider>
);

export default App;

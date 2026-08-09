import React from 'react';
import type { Worker } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface PatientInfoProps {
  worker: Worker;
}

const PatientInfo: React.FC<PatientInfoProps> = ({ worker }) => {
  const { t } = useLanguage();
  return (
    <div className="rounded-lg border bg-surface p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-bold text-gray-900">{t('modal_patient_info_title')}</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="text-sm font-medium text-gray-500">{t('fullNameLabel')}</p>
          <p className="text-md font-semibold text-gray-800">{worker.name}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">{t('phoneLabel')}</p>
          <p className="text-md font-semibold text-gray-800">{worker.phone}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">{t('aadharLabel')}</p>
          <p className="text-md font-semibold text-gray-800">{worker.aadhar}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">{t('workplaceLabel')}</p>
          <p className="text-md font-semibold text-gray-800">{worker.workplace}</p>
        </div>
        <div className="sm:col-span-2">
          <p className="text-sm font-medium text-gray-500">{t('wd_home_allergies')}</p>
          <p className="text-md font-semibold text-gray-800">{worker.allergies.length > 0 ? worker.allergies.join(', ') : t('wd_home_noAllergies')}</p>
        </div>
      </div>
    </div>
  );
};

export default PatientInfo;

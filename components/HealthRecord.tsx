import React from 'react';
import type { HealthRecordEntry } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import { useLanguage } from '../contexts/LanguageContext';

interface HealthRecordProps {
  records: HealthRecordEntry[];
  onAddNew?: () => void;
}

const HealthRecord: React.FC<HealthRecordProps> = ({ records, onAddNew }) => {
  const { t } = useLanguage();

  const getTranslatedRecordType = (type: HealthRecordEntry['type']) => {
    const keyMap = {
      'Diagnosis': 'hr_type_diagnosis',
      'Vaccination': 'hr_type_vaccination',
      'Screening': 'hr_type_screening',
      'Report': 'hr_type_report',
      'Note': 'hr_type_note',
    };
    return t(keyMap[type] as any);
  };
  
  const getRecordIcon = (type: string) => {
    switch (type) {
      case 'Diagnosis': return '🩺';
      case 'Vaccination': return '💉';
      case 'Screening': return '🔬';
      case 'Report': return '📄';
      case 'Note': return '📝';
      default: return '📋';
    }
  };

  return (
    <div className="rounded-lg border bg-surface shadow-sm">
      <div className="flex items-center justify-between border-b p-4">
        <h3 className="text-lg font-bold text-gray-900">{t('hr_title')}</h3>
        {onAddNew && (
          <button onClick={onAddNew} className="flex items-center space-x-2 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-dark">
            <PlusIcon className="h-4 w-4" />
            <span>{t('hr_addNew')}</span>
          </button>
        )}
      </div>
      <div className="max-h-96 overflow-y-auto">
        <ul className="divide-y divide-gray-200">
          {records.length > 0 ? (
            records.map(record => (
              <li key={record.id} className="p-4 hover:bg-gray-50">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <span className="text-2xl">{getRecordIcon(record.type)}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-800">
                      {getTranslatedRecordType(record.type)} - {record.date}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">{record.details}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {t('hr_by')}: {record.doctor}
                    </p>
                  </div>
                </div>
              </li>
            ))
          ) : (
            <li className="p-4 text-center text-sm text-gray-500">
              {t('hr_noRecords')}
            </li>
          )}
        </ul>
      </div>
    </div>
  );
};

export default HealthRecord;
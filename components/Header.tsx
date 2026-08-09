import React from 'react';
import type { User } from '../types';
import { UserIcon } from './icons/UserIcon';
import { useLanguage } from '../contexts/LanguageContext';
import type { Language } from '../translations';

interface HeaderProps {
    user: User;
    onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ user, onLogout }) => {
  const { t, language, setLanguage } = useLanguage();
  return (
    <header className="flex h-16 flex-shrink-0 items-center justify-between border-b border-gray-200 bg-surface px-4 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-xl font-bold text-gray-800">
          Aarogya <span className="text-primary-dark">Mithra</span>
        </h1>
      </div>
      <div className="flex items-center space-x-4">
        <div className="flex-shrink-0">
          <select 
            value={language} 
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="rounded-md border-gray-300 text-sm shadow-sm focus:border-primary-dark focus:ring-primary-dark"
            aria-label="Select language"
          >
            <option value="en">English</option>
            <option value="ml">മലയാളം</option>
            <option value="hi">हिन्दी</option>
          </select>
        </div>
        <div className="text-right">
            <p className="font-semibold text-gray-800">{user.name}</p>
            <p className="text-xs capitalize text-gray-500">{user.role === 'worker' ? t('headerRoleWorker') : t('headerRoleDoctor')}</p>
        </div>
        <UserIcon className="h-8 w-8 text-gray-600" />
        <button 
            onClick={onLogout}
            className="rounded-md bg-red-500 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
        >
          {t('logout')}
        </button>
      </div>
    </header>
  );
};

export default Header;

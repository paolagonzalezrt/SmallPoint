import React, { useState } from 'react';
import { usePos } from '../context/PosContext';
import { translations } from '../translations';
import { LogOut, User } from 'lucide-react';

export const LockScreen: React.FC = () => {
  const { 
    currentUser, 
    unlockScreen, 
    logoutUser, 
    activeLanguage 
  } = usePos();

  const t = translations[activeLanguage];
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(false);
    if (!password) return;

    const success = unlockScreen(password);
    if (!success) {
      setError(true);
      setPassword('');
    }
  };

  return (
    <div className="fixed inset-0 z-100 flex flex-col items-center justify-center bg-neutral-50 p-6 selection:bg-indigo-600 selection:text-white font-sans">
      <div className="max-w-[280px] w-full text-center">
        
        {/* Header Information */}
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          {t.screenLocked}
        </h2>
        <div className="mt-1 flex items-center justify-center space-x-1.5 text-xs font-semibold text-slate-600">
          <User className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          <span>{currentUser ? currentUser.name : ''}</span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-left">
          {error && (
            <p className="text-xs font-medium text-red-600 text-center">
              {t.incorrectPin}
            </p>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              {activeLanguage === 'es' ? 'Contraseña' : 'Password'}
            </label>
            <input
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => {
                setError(false);
                setPassword(e.target.value);
              }}
              placeholder="••••••••"
              className="w-full h-10 px-3 bg-white hover:border-slate-300 focus:bg-white text-xs font-bold text-slate-900 rounded-none border border-slate-200 focus:border-indigo-600 focus:outline-hidden transition-all shadow-2xs"
            />
          </div>

          <button
            type="submit"
            className="w-full h-10 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-none shadow-xs transition-all cursor-pointer flex items-center justify-center active:scale-98"
          >
            <span>{t.unlockButton}</span>
          </button>
        </form>

        {/* Quick logout (Switch Users) */}
        <button
          type="button"
          onClick={logoutUser}
          className="mt-6 inline-flex items-center space-x-1.5 text-xs text-slate-400 hover:text-indigo-600 font-semibold cursor-pointer transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>{activeLanguage === 'es' ? 'Cambiar de usuario' : 'Switch user'}</span>
        </button>

      </div>
    </div>
  );
};

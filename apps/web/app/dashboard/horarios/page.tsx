'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTheme, ThemeToggle } from '@/contexts/ThemeContext';

interface BusinessHour {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isEnabled: boolean;
}

const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export default function HorariosPage() {
  const { theme } = useTheme();
  const router = useRouter();
  const [hours, setHours] = useState<BusinessHour[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    fetchHours(token);
  }, [router]);

  const fetchHours = async (token: string) => {
    try {
      const res = await fetch('http://localhost:3001/api/availability/business-hours', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        // Garantir que todos os dias existam
        const allDays = DAYS.map((_, i) => {
          const existing = data.find((h: BusinessHour) => h.dayOfWeek === i);
          return existing || {
            dayOfWeek: i,
            startTime: '09:00',
            endTime: '18:00',
            isEnabled: i !== 0, // Domingo desabilitado por padrão
          };
        });
        setHours(allDays);
      }
    } catch (error) {
      console.error('Erro ao buscar horários:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (dayOfWeek: number, field: string, value: string | boolean) => {
    setHours(hours.map(h => 
      h.dayOfWeek === dayOfWeek ? { ...h, [field]: value } : h
    ));
  };

  const handleSave = async () => {
    const token = localStorage.getItem('token');
    setSaving(true);

    try {
      await fetch('http://localhost:3001/api/availability/business-hours', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(hours.map(h => ({
          dayOfWeek: h.dayOfWeek,
          startTime: h.startTime,
          endTime: h.endTime,
          isEnabled: h.isEnabled,
        }))),
      });
      alert('Horários salvos com sucesso!');
    } catch (error) {
      console.error('Erro:', error);
      alert('Erro ao salvar horários');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <header className={`backdrop-blur-xl border-b sticky top-0 z-50 ${
        theme === 'dark' ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200'
      }`}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className={`flex items-center gap-2 transition-colors ${
              theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span className="font-medium">Voltar</span>
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500/20 rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Horários</h1>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-medium hover:from-amber-400 hover:to-orange-400 transition-all disabled:opacity-50 shadow-lg shadow-amber-500/25"
            >
              {saving ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Salvando...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="hidden sm:inline">Salvar</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className={`w-10 h-10 border-4 rounded-full animate-spin ${
              theme === 'dark' ? 'border-slate-700 border-t-amber-500' : 'border-slate-300 border-t-amber-500'
            }`}></div>
            <p className={`mt-4 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>Carregando horários...</p>
          </div>
        ) : (
          <div className={`backdrop-blur-sm rounded-2xl border divide-y ${
            theme === 'dark' 
              ? 'bg-slate-800/50 border-slate-700/50 divide-slate-700/50' 
              : 'bg-white border-slate-200 divide-slate-100'
          }`}>
            {hours.map((hour) => (
              <div key={hour.dayOfWeek} className="p-5 flex items-center gap-4">
                <label className="flex items-center gap-3 w-36">
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={hour.isEnabled}
                      onChange={(e) => handleChange(hour.dayOfWeek, 'isEnabled', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className={`w-11 h-6 peer-focus:ring-2 peer-focus:ring-amber-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500 peer-checked:after:bg-white cursor-pointer ${
                      theme === 'dark' ? 'bg-slate-700 after:bg-slate-400' : 'bg-slate-300 after:bg-white'
                    }`}></div>
                  </div>
                  <span className={`font-medium ${
                    hour.isEnabled 
                      ? (theme === 'dark' ? 'text-white' : 'text-slate-900') 
                      : (theme === 'dark' ? 'text-slate-500' : 'text-slate-400')
                  }`}>
                    {DAYS[hour.dayOfWeek]}
                  </span>
                </label>

                {hour.isEnabled ? (
                  <div className="flex items-center gap-3 flex-1">
                    <input
                      type="time"
                      value={hour.startTime}
                      onChange={(e) => handleChange(hour.dayOfWeek, 'startTime', e.target.value)}
                      className={`px-4 py-2.5 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent ${
                        theme === 'dark' 
                          ? 'bg-slate-900/50 border border-slate-700 text-white' 
                          : 'bg-slate-50 border border-slate-200 text-slate-900'
                      }`}
                    />
                    <span className={theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}>até</span>
                    <input
                      type="time"
                      value={hour.endTime}
                      onChange={(e) => handleChange(hour.dayOfWeek, 'endTime', e.target.value)}
                      className={`px-4 py-2.5 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent ${
                        theme === 'dark' 
                          ? 'bg-slate-900/50 border border-slate-700 text-white' 
                          : 'bg-slate-50 border border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                ) : (
                  <span className={`italic ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>Fechado</span>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

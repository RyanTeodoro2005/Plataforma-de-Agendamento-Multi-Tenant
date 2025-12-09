'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTheme, ThemeToggle } from '@/contexts/ThemeContext';

interface Appointment {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  notes?: string;
  customer: { name: string; email: string; phone?: string };
  service: { name: string; durationMinutes: number };
}

export default function AgendamentosPage() {
  const { theme } = useTheme();
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    fetchAppointments(token);
  }, [router]);

  const fetchAppointments = async (token: string) => {
    try {
      const res = await fetch('http://localhost:3001/api/appointments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAppointments(data);
      }
    } catch (error) {
      console.error('Erro ao buscar agendamentos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id: string, action: 'complete' | 'cancel' | 'no-show') => {
    const token = localStorage.getItem('token');
    try {
      await fetch(`http://localhost:3001/api/appointments/${id}/${action}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      fetchAppointments(token!);
    } catch (error) {
      console.error('Erro:', error);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'CONFIRMED': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'COMPLETED': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'CANCELLED': return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
      case 'NO_SHOW': return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
      default: return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'CONFIRMED': return 'Confirmado';
      case 'COMPLETED': return 'Concluído';
      case 'CANCELLED': return 'Cancelado';
      case 'NO_SHOW': return 'Não compareceu';
      default: return 'Pendente';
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
            <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h1 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Agendamentos</h1>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className={`w-10 h-10 border-4 rounded-full animate-spin ${
              theme === 'dark' ? 'border-slate-700 border-t-blue-500' : 'border-slate-300 border-t-blue-500'
            }`}></div>
            <p className={`mt-4 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>Carregando agendamentos...</p>
          </div>
        ) : appointments.length === 0 ? (
          <div className={`backdrop-blur-sm rounded-2xl border p-12 text-center ${
            theme === 'dark' ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white border-slate-200'
          }`}>
            <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 ${
              theme === 'dark' ? 'bg-slate-700/50' : 'bg-slate-100'
            }`}>
              <svg className={`w-10 h-10 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className={`text-xl font-semibold mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Nenhum agendamento</h3>
            <p className={theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}>Compartilhe seu link para receber agendamentos.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map((apt) => (
              <div key={apt.id} className={`backdrop-blur-sm rounded-2xl border p-6 transition-all ${
                theme === 'dark' 
                  ? 'bg-slate-800/50 border-slate-700/50 hover:border-slate-600/50' 
                  : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
              }`}>
                <div className="flex items-start justify-between">
                  <div className="flex gap-4">
                    <div className={`text-center rounded-xl p-3 min-w-[90px] ${
                      theme === 'dark' 
                        ? 'bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/30' 
                        : 'bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200'
                    }`}>
                      <div className={`text-2xl font-bold ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>{formatTime(apt.startTime)}</div>
                      <div className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>{formatDate(apt.startTime)}</div>
                    </div>
                    <div>
                      <h3 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{apt.customer.name}</h3>
                      <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>{apt.customer.email}</p>
                      {apt.customer.phone && <p className={`text-sm ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>{apt.customer.phone}</p>}
                      <div className="mt-2">
                        <span className={`inline-block text-xs px-3 py-1 rounded-lg border ${
                          theme === 'dark' 
                            ? 'bg-slate-700/50 text-slate-300 border-slate-600/50' 
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {apt.service.name} • {apt.service.durationMinutes}min
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-3">
                    <span className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${getStatusColor(apt.status)}`}>
                      {getStatusLabel(apt.status)}
                    </span>
                    {apt.status === 'CONFIRMED' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAction(apt.id, 'complete')}
                          className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                            theme === 'dark' 
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30' 
                              : 'bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          Concluir
                        </button>
                        <button
                          onClick={() => handleAction(apt.id, 'no-show')}
                          className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                            theme === 'dark' 
                              ? 'bg-slate-600/30 text-slate-400 border border-slate-500/30 hover:bg-slate-600/50' 
                              : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          Não veio
                        </button>
                        <button
                          onClick={() => handleAction(apt.id, 'cancel')}
                          className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                            theme === 'dark' 
                              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 hover:bg-rose-500/30' 
                              : 'bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100'
                          }`}
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTheme, ThemeToggle } from '@/contexts/ThemeContext';

interface TenantSettings {
  id: string;
  name: string;
  email: string;
  phone?: string;
  timezone: string;
  settings: {
    minAdvanceBookingHours: number;
    maxAdvanceBookingDays: number;
    slotDurationMinutes: number;
    bufferBetweenMinutes: number;
    sendConfirmationEmail: boolean;
    sendReminderEmail: boolean;
    reminderHoursBefore: number;
    primaryColor: string;
    welcomeMessage?: string;
  };
}

export default function ConfiguracoesPage() {
  const { theme } = useTheme();
  const router = useRouter();
  const [tenant, setTenant] = useState<TenantSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('geral');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    timezone: 'America/Sao_Paulo',
  });

  const [settingsData, setSettingsData] = useState({
    minAdvanceBookingHours: 1,
    maxAdvanceBookingDays: 30,
    slotDurationMinutes: 30,
    bufferBetweenMinutes: 0,
    sendConfirmationEmail: true,
    sendReminderEmail: true,
    reminderHoursBefore: 24,
    primaryColor: '#3B82F6',
    welcomeMessage: '',
  });

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    fetchTenant(token);
  }, [router]);

  const fetchTenant = async (token: string) => {
    try {
      const res = await fetch('http://localhost:3001/api/tenants/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setTenant(data);
        setFormData({
          name: data.name,
          email: data.email,
          phone: data.phone || '',
          timezone: data.timezone,
        });
        if (data.settings) {
          setSettingsData({
            minAdvanceBookingHours: data.settings.minAdvanceBookingHours,
            maxAdvanceBookingDays: data.settings.maxAdvanceBookingDays,
            slotDurationMinutes: data.settings.slotDurationMinutes,
            bufferBetweenMinutes: data.settings.bufferBetweenMinutes,
            sendConfirmationEmail: data.settings.sendConfirmationEmail,
            sendReminderEmail: data.settings.sendReminderEmail,
            reminderHoursBefore: data.settings.reminderHoursBefore,
            primaryColor: data.settings.primaryColor,
            welcomeMessage: data.settings.welcomeMessage || '',
          });
        }
      }
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveGeneral = async () => {
    const token = localStorage.getItem('token');
    setSaving(true);
    try {
      await fetch('http://localhost:3001/api/tenants/me', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });
      alert('Dados salvos com sucesso!');
    } catch (error) {
      alert('Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async () => {
    const token = localStorage.getItem('token');
    setSaving(true);
    try {
      await fetch('http://localhost:3001/api/tenants/me/settings', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settingsData),
      });
      alert('Configurações salvas com sucesso!');
    } catch (error) {
      alert('Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${theme === 'dark' ? 'bg-slate-900' : 'bg-slate-50'}`}>
        <div className="flex flex-col items-center gap-4">
          <div className={`w-10 h-10 border-4 rounded-full animate-spin ${
            theme === 'dark' ? 'border-slate-700 border-t-slate-400' : 'border-slate-300 border-t-slate-500'
          }`}></div>
          <p className={theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}>Carregando...</p>
        </div>
      </div>
    );
  }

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
            <div className="flex items-center gap-3 ml-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                theme === 'dark' ? 'bg-slate-600/30' : 'bg-slate-100'
              }`}>
                <svg className={`w-5 h-5 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h1 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Configurações</h1>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Tabs */}
        <div className={`flex gap-1 mb-6 p-1.5 rounded-xl w-fit border ${
          theme === 'dark' ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white border-slate-200'
        }`}>
          {[
            { id: 'geral', label: 'Dados Gerais', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
            { id: 'agendamento', label: 'Agendamento', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
            { id: 'notificacoes', label: 'Notificações', icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? (theme === 'dark' ? 'bg-slate-700 text-white shadow-lg' : 'bg-blue-500 text-white shadow-lg')
                  : (theme === 'dark' ? 'text-slate-400 hover:text-white hover:bg-slate-700/50' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100')
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={tab.icon} />
              </svg>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab: Dados Gerais */}
        {activeTab === 'geral' && (
          <div className={`backdrop-blur-sm rounded-2xl border p-6 ${
            theme === 'dark' ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white border-slate-200'
          }`}>
            <h2 className={`text-lg font-semibold mb-6 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Dados da Empresa</h2>
            <div className="space-y-5 max-w-md">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Nome da Empresa</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={`w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark' 
                      ? 'bg-slate-900/50 border border-slate-700 text-white' 
                      : 'bg-slate-50 border border-slate-200 text-slate-900'
                  }`}
                />
              </div>
              <div>
                <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={`w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark' 
                      ? 'bg-slate-900/50 border border-slate-700 text-white' 
                      : 'bg-slate-50 border border-slate-200 text-slate-900'
                  }`}
                />
              </div>
              <div>
                <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Telefone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className={`w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark' 
                      ? 'bg-slate-900/50 border border-slate-700 text-white' 
                      : 'bg-slate-50 border border-slate-200 text-slate-900'
                  }`}
                />
              </div>
              <div>
                <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Fuso Horário</label>
                <select
                  value={formData.timezone}
                  onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                  className={`w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark' 
                      ? 'bg-slate-900/50 border border-slate-700 text-white' 
                      : 'bg-slate-50 border border-slate-200 text-slate-900'
                  }`}
                >
                  <option value="America/Sao_Paulo">São Paulo (GMT-3)</option>
                  <option value="America/Manaus">Manaus (GMT-4)</option>
                  <option value="America/Fortaleza">Fortaleza (GMT-3)</option>
                  <option value="America/Recife">Recife (GMT-3)</option>
                </select>
              </div>
              <button
                onClick={handleSaveGeneral}
                disabled={saving}
                className="mt-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-500 hover:to-indigo-500 transition-all disabled:opacity-50 shadow-lg shadow-blue-500/25"
              >
                {saving ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </div>
        )}

        {/* Tab: Agendamento */}
        {activeTab === 'agendamento' && (
          <div className={`backdrop-blur-sm rounded-2xl border p-6 ${
            theme === 'dark' ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white border-slate-200'
          }`}>
            <h2 className={`text-lg font-semibold mb-6 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Configurações de Agendamento</h2>
            <div className="space-y-5 max-w-md">
              <div>
                <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Antecedência mínima (horas)</label>
                <input
                  type="number"
                  min={0}
                  value={settingsData.minAdvanceBookingHours}
                  onChange={(e) => setSettingsData({ ...settingsData, minAdvanceBookingHours: Number(e.target.value) })}
                  className={`w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark' 
                      ? 'bg-slate-900/50 border border-slate-700 text-white' 
                      : 'bg-slate-50 border border-slate-200 text-slate-900'
                  }`}
                />
                <p className={`text-xs mt-2 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>Quantas horas antes o cliente pode agendar</p>
              </div>
              <div>
                <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Antecedência máxima (dias)</label>
                <input
                  type="number"
                  min={1}
                  value={settingsData.maxAdvanceBookingDays}
                  onChange={(e) => setSettingsData({ ...settingsData, maxAdvanceBookingDays: Number(e.target.value) })}
                  className={`w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark' 
                      ? 'bg-slate-900/50 border border-slate-700 text-white' 
                      : 'bg-slate-50 border border-slate-200 text-slate-900'
                  }`}
                />
                <p className={`text-xs mt-2 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>Quantos dias no futuro o cliente pode agendar</p>
              </div>
              <div>
                <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Duração do slot (minutos)</label>
                <select
                  value={settingsData.slotDurationMinutes}
                  onChange={(e) => setSettingsData({ ...settingsData, slotDurationMinutes: Number(e.target.value) })}
                  className={`w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark' 
                      ? 'bg-slate-900/50 border border-slate-700 text-white' 
                      : 'bg-slate-50 border border-slate-200 text-slate-900'
                  }`}
                >
                  <option value={15}>15 minutos</option>
                  <option value={30}>30 minutos</option>
                  <option value={45}>45 minutos</option>
                  <option value={60}>60 minutos</option>
                </select>
              </div>
              <div>
                <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Intervalo entre agendamentos (minutos)</label>
                <input
                  type="number"
                  min={0}
                  value={settingsData.bufferBetweenMinutes}
                  onChange={(e) => setSettingsData({ ...settingsData, bufferBetweenMinutes: Number(e.target.value) })}
                  className={`w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    theme === 'dark' 
                      ? 'bg-slate-900/50 border border-slate-700 text-white' 
                      : 'bg-slate-50 border border-slate-200 text-slate-900'
                  }`}
                />
              </div>
              <button
                onClick={handleSaveSettings}
                disabled={saving}
                className="mt-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-500 hover:to-indigo-500 transition-all disabled:opacity-50 shadow-lg shadow-blue-500/25"
              >
                {saving ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </div>
        )}

        {/* Tab: Notificações */}
        {activeTab === 'notificacoes' && (
          <div className={`backdrop-blur-sm rounded-2xl border p-6 ${
            theme === 'dark' ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white border-slate-200'
          }`}>
            <h2 className={`text-lg font-semibold mb-6 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Notificações por Email</h2>
            <div className="space-y-5 max-w-md">
              <label className={`flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-colors ${
                theme === 'dark' 
                  ? 'bg-slate-900/30 border-slate-700/50 hover:border-slate-600/50' 
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300'
              }`}>
                <div className="relative mt-0.5">
                  <input
                    type="checkbox"
                    checked={settingsData.sendConfirmationEmail}
                    onChange={(e) => setSettingsData({ ...settingsData, sendConfirmationEmail: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className={`w-11 h-6 peer-focus:ring-2 peer-focus:ring-blue-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500 peer-checked:after:bg-white ${
                    theme === 'dark' ? 'bg-slate-700 after:bg-slate-400' : 'bg-slate-300 after:bg-white'
                  }`}></div>
                </div>
                <div>
                  <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Email de confirmação</span>
                  <p className={`text-sm mt-1 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Enviar quando um agendamento for criado</p>
                </div>
              </label>
              <label className={`flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-colors ${
                theme === 'dark' 
                  ? 'bg-slate-900/30 border-slate-700/50 hover:border-slate-600/50' 
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300'
              }`}>
                <div className="relative mt-0.5">
                  <input
                    type="checkbox"
                    checked={settingsData.sendReminderEmail}
                    onChange={(e) => setSettingsData({ ...settingsData, sendReminderEmail: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className={`w-11 h-6 peer-focus:ring-2 peer-focus:ring-blue-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500 peer-checked:after:bg-white ${
                    theme === 'dark' ? 'bg-slate-700 after:bg-slate-400' : 'bg-slate-300 after:bg-white'
                  }`}></div>
                </div>
                <div>
                  <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Email de lembrete</span>
                  <p className={`text-sm mt-1 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Enviar lembrete antes do agendamento</p>
                </div>
              </label>
              {settingsData.sendReminderEmail && (
                <div className={`ml-4 pl-4 border-l-2 ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'}`}>
                  <label className={`block text-sm font-semibold mb-2 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Enviar lembrete com antecedência de</label>
                  <select
                    value={settingsData.reminderHoursBefore}
                    onChange={(e) => setSettingsData({ ...settingsData, reminderHoursBefore: Number(e.target.value) })}
                    className={`w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      theme === 'dark' 
                        ? 'bg-slate-900/50 border border-slate-700 text-white' 
                        : 'bg-slate-50 border border-slate-200 text-slate-900'
                    }`}
                  >
                    <option value={1}>1 hora</option>
                    <option value={2}>2 horas</option>
                    <option value={4}>4 horas</option>
                    <option value={12}>12 horas</option>
                    <option value={24}>24 horas</option>
                    <option value={48}>48 horas</option>
                  </select>
                </div>
              )}
              <button
                onClick={handleSaveSettings}
                disabled={saving}
                className="mt-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-500 hover:to-indigo-500 transition-all disabled:opacity-50 shadow-lg shadow-blue-500/25"
              >
                {saving ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTheme, ThemeToggle } from '@/contexts/ThemeContext';

interface Tenant {
  id: string;
  name: string;
  slug: string;
  phone?: string;
  services: Service[];
}

interface Service {
  id: string;
  name: string;
  description?: string;
  durationMinutes: number;
  price?: number;
  color: string;
}

interface TimeSlot {
  startTime: string;
  endTime: string;
  available: boolean;
}

interface Customer {
  id: string;
  name: string;
  email: string;
}

export default function AgendarPage() {
  const { theme } = useTheme();
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Etapas: 0 = login, 1 = serviço, 2 = data/hora, 3 = confirmação
  const [step, setStep] = useState(0);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showRegister, setShowRegister] = useState(false);
  const [registerData, setRegisterData] = useState({ name: '', email: '', phone: '' });

  const [formData, setFormData] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    notes: '',
  });

  useEffect(() => {
    // Sempre salva o slug e redireciona para login do cliente
    // O fluxo é: Link → Login → Home do cliente → Agendar
    localStorage.setItem('pendingBookingSlug', slug);
    router.push('/cliente/login');
  }, [slug, router]);

  const fetchTenant = async () => {
    try {
      const res = await fetch(`http://localhost:3001/api/tenants/slug/${slug}`);
      if (!res.ok) throw new Error('Empresa não encontrada');
      const data = await res.json();
      setTenant(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchSlots = async (date: string) => {
    if (!selectedService) return;
    setLoadingSlots(true);
    try {
      const res = await fetch(
        `http://localhost:3001/api/availability/slots/${slug}?date=${date}&serviceId=${selectedService.id}`
      );
      if (res.ok) {
        const data = await res.json();
        setSlots(data);
      }
    } catch (error) {
      console.error('Erro ao buscar horários:', error);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleDateChange = (date: string) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    fetchSlots(date);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`http://localhost:3001/api/appointments/public/${slug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          serviceId: selectedService?.id,
          startTime: selectedSlot?.startTime,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Erro ao agendar');
      }

      setSuccess(true);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await fetch('http://localhost:3001/api/customers/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Email não encontrado');
      }
      localStorage.setItem('customerToken', data.token);
      localStorage.setItem('customer', JSON.stringify(data.customer));
      setCustomer(data.customer);
      setFormData({
        customerName: data.customer.name,
        customerEmail: data.customer.email,
        customerPhone: '',
        notes: '',
      });
      setStep(1);
    } catch (err: any) {
      setLoginError(err.message);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await fetch('http://localhost:3001/api/customers/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerData),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Erro ao criar conta');
      }
      localStorage.setItem('customerToken', data.token);
      localStorage.setItem('customer', JSON.stringify(data.customer));
      setCustomer(data.customer);
      setFormData({
        customerName: data.customer.name,
        customerEmail: data.customer.email,
        customerPhone: registerData.phone,
        notes: '',
      });
      setStep(1);
    } catch (err: any) {
      setLoginError(err.message);
    } finally {
      setLoginLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${
        theme === 'dark' 
          ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900' 
          : 'bg-gradient-to-br from-slate-50 via-white to-blue-50'
      }`}>
        <div className="flex flex-col items-center gap-4">
          <div className={`w-12 h-12 border-4 rounded-full animate-spin ${
            theme === 'dark' ? 'border-slate-700 border-t-blue-500' : 'border-blue-200 border-t-blue-600'
          }`}></div>
          <p className={`font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Carregando...</p>
        </div>
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${
        theme === 'dark' 
          ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900' 
          : 'bg-gradient-to-br from-slate-50 via-white to-blue-50'
      }`}>
        <div className="text-center">
          <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 ${
            theme === 'dark' ? 'bg-rose-500/20' : 'bg-rose-100'
          }`}>
            <svg className={`w-10 h-10 ${theme === 'dark' ? 'text-rose-400' : 'text-rose-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Empresa não encontrada</h1>
          <p className={`mb-6 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Verifique o link e tente novamente.</p>
          <Link href="/cliente/agendamentos" className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Voltar
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${
        theme === 'dark' 
          ? 'bg-gradient-to-br from-slate-900 via-emerald-900/20 to-slate-900' 
          : 'bg-gradient-to-br from-emerald-50 via-white to-teal-50'
      }`}>
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className={`absolute -top-40 -right-40 w-80 h-80 rounded-full blur-3xl ${
            theme === 'dark' ? 'bg-emerald-500/10' : 'bg-emerald-400/20'
          }`}></div>
          <div className={`absolute -bottom-40 -left-40 w-80 h-80 rounded-full blur-3xl ${
            theme === 'dark' ? 'bg-teal-500/10' : 'bg-teal-400/20'
          }`}></div>
        </div>
        
        <div className={`relative backdrop-blur-xl rounded-3xl shadow-xl p-8 max-w-md w-full text-center ${
          theme === 'dark' 
            ? 'bg-slate-800/50 border border-emerald-500/20' 
            : 'bg-white/80 border border-emerald-100 shadow-emerald-200/50'
        }`}>
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/30">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Agendamento Confirmado!</h1>
          <p className={`mb-6 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
            Você receberá uma confirmação em breve.
          </p>
          
          <div className={`rounded-2xl p-5 text-left mb-6 ${
            theme === 'dark' ? 'bg-slate-900/50 border border-slate-700' : 'bg-slate-50 border border-slate-200'
          }`}>
            <div className={`flex items-center gap-3 mb-4 pb-4 border-b ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'}`}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: selectedService?.color + '20' }}>
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: selectedService?.color }} />
              </div>
              <div>
                <p className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{selectedService?.name}</p>
                <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>{selectedService?.durationMinutes} min</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex flex-col items-center justify-center text-white">
                <span className="text-lg font-bold leading-none">{new Date(selectedSlot?.startTime || '').getDate()}</span>
                <span className="text-[10px] uppercase opacity-80">{new Date(selectedSlot?.startTime || '').toLocaleDateString('pt-BR', { month: 'short' })}</span>
              </div>
              <div>
                <p className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  {new Date(selectedSlot?.startTime || '').toLocaleDateString('pt-BR', {
                    weekday: 'long',
                  })}
                </p>
                <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>às {formatTime(selectedSlot?.startTime || '')}</p>
              </div>
            </div>
          </div>
          
          <Link
            href="/cliente/agendamentos"
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-500 hover:to-indigo-500 transition-all shadow-lg shadow-blue-500/25"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Ver meus agendamentos
          </Link>
          <button
            onClick={() => {
              setSuccess(false);
              setStep(1);
              setSelectedService(null);
              setSelectedSlot(null);
              setSelectedDate('');
            }}
            className={`w-full mt-3 py-3.5 border rounded-xl font-medium transition-colors ${
              theme === 'dark' 
                ? 'border-slate-700 text-slate-300 hover:bg-slate-700/50' 
                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Fazer outro agendamento
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${
      theme === 'dark' 
        ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900' 
        : 'bg-gradient-to-br from-slate-50 via-white to-blue-50'
    }`}>
      {/* Theme Toggle */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute -top-40 -right-40 w-80 h-80 rounded-full blur-3xl ${
          theme === 'dark' ? 'bg-blue-500/10' : 'bg-blue-400/20'
        }`}></div>
        <div className={`absolute -bottom-40 -left-40 w-80 h-80 rounded-full blur-3xl ${
          theme === 'dark' ? 'bg-indigo-500/10' : 'bg-indigo-400/20'
        }`}></div>
      </div>

      <div className="relative max-w-lg mx-auto px-4 py-6">
        {/* Header com botão voltar */}
        <div className="mb-6">
          <Link
            href="/cliente/agendamentos"
            className={`inline-flex items-center gap-2 transition-colors mb-4 ${
              theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span className="font-medium">Voltar</span>
          </Link>
          
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg shadow-blue-500/30 mb-4">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <h1 className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{tenant.name}</h1>
            <p className={`mt-1 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
              {step === 0 ? 'Entre para agendar' : 'Agende seu horário'}
            </p>
          </div>
        </div>

        {/* Progress - só mostra após login */}
        {step > 0 && (
          <div className="flex justify-center items-center gap-2 mb-6">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all ${
                    step >= s 
                      ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25' 
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {s}
                </div>
                {s < 3 && (
                  <div className={`w-12 h-1 mx-1 rounded ${step > s ? 'bg-blue-500' : 'bg-slate-200'}`} />
                )}
              </div>
            ))}
          </div>
        )}

        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200/50 p-6">
          {/* Step 0: Login */}
          {step === 0 && (
            <div>
              {!showRegister ? (
                <>
                  <h2 className="text-xl font-bold text-slate-900 mb-2 text-center">Acesse sua conta</h2>
                  <p className="text-slate-500 text-sm text-center mb-6">Entre com seu email para continuar</p>
                  {loginError && (
                    <div className="flex items-center gap-3 bg-rose-50 text-rose-600 p-4 rounded-2xl mb-6 border border-rose-100">
                      <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-sm font-medium">{loginError}</span>
                    </div>
                  )}
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Email</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                          <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                          </svg>
                        </div>
                        <input
                          type="email"
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-all"
                          placeholder="seu@email.com"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={loginLoading}
                      className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 shadow-lg shadow-blue-500/25"
                    >
                      {loginLoading ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Entrando...
                        </span>
                      ) : 'Entrar'}
                    </button>
                  </form>
                  <p className="text-center mt-6 text-slate-600">
                    Não tem conta?{' '}
                    <button onClick={() => setShowRegister(true)} className="text-blue-600 hover:text-blue-700 font-semibold">
                      Criar conta
                    </button>
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-xl font-bold text-slate-900 mb-2 text-center">Criar conta</h2>
                  <p className="text-slate-500 text-sm text-center mb-6">Preencha seus dados para continuar</p>
                  {loginError && (
                    <div className="flex items-center gap-3 bg-rose-50 text-rose-600 p-4 rounded-2xl mb-6 border border-rose-100">
                      <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-sm font-medium">{loginError}</span>
                    </div>
                  )}
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Nome completo</label>
                      <input
                        type="text"
                        required
                        value={registerData.name}
                        onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                        className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-all"
                        placeholder="Seu nome"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Email</label>
                      <input
                        type="email"
                        required
                        value={registerData.email}
                        onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                        className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-all"
                        placeholder="seu@email.com"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Telefone</label>
                      <input
                        type="tel"
                        value={registerData.phone}
                        onChange={(e) => setRegisterData({ ...registerData, phone: e.target.value })}
                        className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-all"
                        placeholder="(11) 99999-9999"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loginLoading}
                      className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 shadow-lg shadow-blue-500/25"
                    >
                      {loginLoading ? 'Criando...' : 'Criar conta'}
                    </button>
                  </form>
                  <p className="text-center mt-6 text-slate-600">
                    Já tem conta?{' '}
                    <button onClick={() => setShowRegister(false)} className="text-blue-600 hover:text-blue-700 font-semibold">
                      Entrar
                    </button>
                  </p>
                </>
              )}
              <div className="mt-6 pt-4 border-t border-slate-200 text-center">
                <Link href="/cliente/agendamentos" className="text-sm text-slate-500 hover:text-slate-700 font-medium">
                  Ver meus agendamentos →
                </Link>
              </div>
            </div>
          )}

          {/* Step 1: Escolher Serviço */}
          {step === 1 && (
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Escolha o serviço</h2>
                  <p className="text-sm text-slate-500">Selecione o que deseja agendar</p>
                </div>
              </div>
              <div className="space-y-3">
                {tenant.services.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">
                    Nenhum serviço disponível no momento.
                  </p>
                ) : (
                  tenant.services.map((service) => (
                    <button
                      key={service.id}
                      onClick={() => {
                        setSelectedService(service);
                        setStep(2);
                      }}
                      className="group w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-left hover:border-blue-400 hover:bg-blue-50 hover:shadow-lg hover:shadow-blue-500/10 transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center"
                          style={{ backgroundColor: service.color + '20' }}
                        >
                          <div className="w-4 h-4 rounded-full" style={{ backgroundColor: service.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">{service.name}</h3>
                          {service.description && (
                            <p className="text-sm text-slate-500 truncate">{service.description}</p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-slate-500 mb-1">{service.durationMinutes} min</p>
                          {service.price && (
                            <p className="font-bold text-slate-900">R$ {service.price.toFixed(2)}</p>
                          )}
                        </div>
                        <svg className="w-5 h-5 text-slate-400 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Step 2: Escolher Data e Hora */}
          {step === 2 && (
            <div>
              <button onClick={() => setStep(1)} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors mb-4">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                <span className="font-medium">Voltar</span>
              </button>
              
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
                  <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Data e horário</h2>
                  <p className="text-sm text-slate-500">Quando você quer agendar?</p>
                </div>
              </div>

              {/* Serviço selecionado */}
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl mb-6 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: selectedService?.color + '20' }}>
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: selectedService?.color }} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-slate-900">{selectedService?.name}</p>
                  <p className="text-xs text-slate-500">{selectedService?.durationMinutes} min</p>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-slate-700 mb-2">Selecione a data</label>
                <input
                  type="date"
                  min={getMinDate()}
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-all"
                />
              </div>

              {selectedDate && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-3">Horários disponíveis</label>
                  {loadingSlots ? (
                    <div className="flex flex-col items-center justify-center py-8">
                      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                      <p className="text-sm text-slate-500 mt-3">Buscando horários...</p>
                    </div>
                  ) : slots.filter(s => s.available).length === 0 ? (
                    <div className="text-center py-8 bg-slate-50 rounded-2xl">
                      <svg className="w-12 h-12 text-slate-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-slate-500">Nenhum horário disponível nesta data.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {slots
                        .filter((slot) => slot.available)
                        .map((slot) => (
                          <button
                            key={slot.startTime}
                            onClick={() => setSelectedSlot(slot)}
                            className={`py-3 rounded-xl text-center font-medium transition-all ${
                              selectedSlot?.startTime === slot.startTime
                                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            }`}
                          >
                            {formatTime(slot.startTime)}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {selectedSlot && (
                <button
                  onClick={() => setStep(3)}
                  className="w-full mt-6 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg shadow-blue-500/25"
                >
                  Continuar
                </button>
              )}
            </div>
          )}

          {/* Step 3: Confirmação */}
          {step === 3 && (
            <div>
              <button onClick={() => setStep(2)} className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors mb-4">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                <span className="font-medium">Voltar</span>
              </button>
              
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                  <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Confirmar agendamento</h2>
                  <p className="text-sm text-slate-500">Revise os detalhes</p>
                </div>
              </div>

              {/* Dados do cliente */}
              <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold">
                    {customer?.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{customer?.name}</p>
                    <p className="text-sm text-slate-500">{customer?.email}</p>
                  </div>
                </div>
              </div>

              {/* Resumo do agendamento */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl mb-4">
                <h3 className="font-semibold text-slate-900 mb-4">Detalhes do agendamento</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Serviço</span>
                    <span className="font-medium text-slate-900">{selectedService?.name}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Duração</span>
                    <span className="font-medium text-slate-900">{selectedService?.durationMinutes} min</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Data</span>
                    <span className="font-medium text-slate-900">
                      {new Date(selectedSlot?.startTime || '').toLocaleDateString('pt-BR', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Horário</span>
                    <span className="font-medium text-slate-900">{formatTime(selectedSlot?.startTime || '')}</span>
                  </div>
                  {selectedService?.price && (
                    <div className="flex justify-between items-center pt-3 border-t border-slate-200">
                      <span className="text-slate-700 font-medium">Total</span>
                      <span className="font-bold text-xl text-slate-900">R$ {selectedService.price.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Observações */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Observações (opcional)
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white transition-all resize-none"
                  rows={2}
                  placeholder="Alguma observação?"
                />
              </div>

              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:from-emerald-600 hover:to-teal-600 transition-all disabled:opacity-50 shadow-lg shadow-emerald-500/25 text-lg"
              >
                {submitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Confirmando...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Confirmar Agendamento
                  </span>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        {tenant.phone && (
          <div className="text-center mt-8">
            <p className="text-slate-400 text-sm">
              Dúvidas? Entre em contato
            </p>
            <a href={`tel:${tenant.phone}`} className="text-blue-600 font-medium hover:text-blue-700">
              {tenant.phone}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

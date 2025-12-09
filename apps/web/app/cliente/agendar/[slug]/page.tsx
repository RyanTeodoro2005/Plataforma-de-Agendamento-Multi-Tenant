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
  isActive?: boolean;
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

export default function ClienteAgendarPage() {
  const { theme } = useTheme();
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    notes: '',
  });

  // Etapas: 1 = serviço, 2 = data/hora, 3 = confirmação
  const [step, setStep] = useState(1);

  useEffect(() => {
    // Verificar se cliente está logado
    const token = localStorage.getItem('customerToken');
    const customerData = localStorage.getItem('customer');
    
    if (!token || !customerData) {
      // Se não está logado, redireciona para login
      localStorage.setItem('pendingBookingSlug', slug);
      router.push('/cliente/login');
      return;
    }

    const parsed = JSON.parse(customerData);
    setCustomer(parsed);
    setFormData({
      customerName: parsed.name,
      customerEmail: parsed.email,
      customerPhone: '',
      notes: '',
    });

    fetchTenant();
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
      const token = localStorage.getItem('customerToken');
      const res = await fetch(`http://localhost:3001/api/appointments/public/${slug}`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          serviceId: selectedService?.id,
          startTime: selectedSlot?.startTime,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Erro ao criar agendamento');
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(price);
  };

  const getNextDays = () => {
    const days = [];
    const today = new Date();
    for (let i = 0; i < 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      days.push(date.toISOString().split('T')[0]);
    }
    return days;
  };

  const formatDayName = (dateStr: string) => {
    return new Date(dateStr + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short' });
  };

  const formatDayNumber = (dateStr: string) => {
    return new Date(dateStr + 'T12:00:00').getDate();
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

  if (error && !tenant) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${
        theme === 'dark' 
          ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900' 
          : 'bg-gradient-to-br from-slate-50 via-white to-blue-50'
      }`}>
        <div className={`text-center p-8 rounded-2xl ${
          theme === 'dark' ? 'bg-slate-800/50 border border-slate-700/50' : 'bg-white border border-slate-200'
        }`}>
          <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className={`text-xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Empresa não encontrada</h2>
          <p className={`mb-4 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>{error}</p>
          <Link href="/cliente/agendamentos" className="text-blue-500 hover:text-blue-400 font-medium">
            ← Voltar para meus agendamentos
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${
        theme === 'dark' 
          ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900' 
          : 'bg-gradient-to-br from-slate-50 via-white to-blue-50'
      }`}>
        <div className={`max-w-md w-full text-center p-8 rounded-3xl ${
          theme === 'dark' ? 'bg-slate-800/50 border border-slate-700/50' : 'bg-white border border-slate-200 shadow-xl'
        }`}>
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/30">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Agendamento Confirmado!</h2>
          <p className={`mb-6 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
            Seu horário foi reservado com sucesso em {tenant?.name}
          </p>
          <div className={`p-4 rounded-xl mb-6 ${theme === 'dark' ? 'bg-slate-700/50' : 'bg-slate-50'}`}>
            <p className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{selectedService?.name}</p>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
              {selectedDate && new Date(selectedDate + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
              {' às '}{selectedSlot && formatTime(selectedSlot.startTime)}
            </p>
          </div>
          <Link
            href="/cliente/agendamentos"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-500 hover:to-indigo-500 transition-all shadow-lg shadow-blue-500/25"
          >
            Ver meus agendamentos
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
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
      {/* Header */}
      <header className={`sticky top-0 z-50 backdrop-blur-xl border-b ${
        theme === 'dark' 
          ? 'bg-slate-800/70 border-slate-700/50' 
          : 'bg-white/70 border-slate-200/50'
      }`}>
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/cliente/agendamentos" className={`flex items-center gap-2 transition-colors ${
              theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span className="font-medium">Voltar</span>
            </Link>
            
            <div className="text-center">
              <h1 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{tenant?.name}</h1>
              <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Agendar horário</p>
            </div>

            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Progress */}
      <div className="max-w-4xl mx-auto px-6 py-6">
        <div className="flex justify-center items-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                  step >= s 
                    ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25' 
                    : (theme === 'dark' ? 'bg-slate-700 text-slate-400' : 'bg-slate-200 text-slate-500')
                }`}
              >
                {s}
              </div>
              {s < 3 && (
                <div className={`w-16 h-1 mx-2 rounded ${
                  step > s 
                    ? 'bg-blue-500' 
                    : (theme === 'dark' ? 'bg-slate-700' : 'bg-slate-200')
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Step 1: Escolher Serviço */}
        {step === 1 && (
          <div>
            <h2 className={`text-xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              Escolha o serviço
            </h2>
            <div className="grid gap-4">
              {tenant?.services.filter(s => s.isActive !== false).map((service) => (
                <button
                  key={service.id}
                  onClick={() => {
                    setSelectedService(service);
                    setStep(2);
                  }}
                  className={`w-full p-5 rounded-2xl border text-left transition-all hover:-translate-y-0.5 ${
                    theme === 'dark' 
                      ? 'bg-slate-800/50 border-slate-700/50 hover:border-blue-500/50' 
                      : 'bg-white border-slate-200 hover:border-blue-300 shadow-sm hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div 
                      className="w-12 h-12 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: service.color + '30' }}
                    >
                      <div className="w-5 h-5 rounded-full" style={{ backgroundColor: service.color }} />
                    </div>
                    <div className="flex-1">
                      <h3 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{service.name}</h3>
                      <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                        {service.durationMinutes} min
                        {service.price && ` • ${formatPrice(service.price)}`}
                      </p>
                    </div>
                    <svg className={`w-5 h-5 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Escolher Data e Horário */}
        {step === 2 && (
          <div>
            <button
              onClick={() => setStep(1)}
              className={`flex items-center gap-2 mb-6 ${theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Trocar serviço
            </button>

            <div className={`p-4 rounded-xl mb-6 ${theme === 'dark' ? 'bg-slate-800/50 border border-slate-700/50' : 'bg-blue-50 border border-blue-100'}`}>
              <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-blue-600'}`}>Serviço selecionado</p>
              <p className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{selectedService?.name}</p>
            </div>

            <h2 className={`text-xl font-bold mb-4 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              Escolha a data
            </h2>
            
            <div className="flex gap-2 overflow-x-auto pb-4 mb-6">
              {getNextDays().map((date) => (
                <button
                  key={date}
                  onClick={() => handleDateChange(date)}
                  className={`flex-shrink-0 w-16 py-3 rounded-xl text-center transition-all ${
                    selectedDate === date
                      ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25'
                      : (theme === 'dark' 
                          ? 'bg-slate-800/50 border border-slate-700/50 text-slate-300 hover:border-blue-500/50' 
                          : 'bg-white border border-slate-200 text-slate-700 hover:border-blue-300')
                  }`}
                >
                  <div className="text-xs uppercase">{formatDayName(date)}</div>
                  <div className="text-lg font-bold">{formatDayNumber(date)}</div>
                </button>
              ))}
            </div>

            {selectedDate && (
              <>
                <h3 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  Horários disponíveis
                </h3>
                
                {loadingSlots ? (
                  <div className="flex justify-center py-8">
                    <div className={`w-8 h-8 border-4 rounded-full animate-spin ${
                      theme === 'dark' ? 'border-slate-700 border-t-blue-500' : 'border-blue-200 border-t-blue-600'
                    }`}></div>
                  </div>
                ) : slots.filter(s => s.available).length === 0 ? (
                  <p className={`text-center py-8 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    Nenhum horário disponível nesta data
                  </p>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                    {slots.filter(s => s.available).map((slot) => (
                      <button
                        key={slot.startTime}
                        onClick={() => {
                          setSelectedSlot(slot);
                          setStep(3);
                        }}
                        className={`py-3 px-4 rounded-xl font-medium transition-all ${
                          theme === 'dark' 
                            ? 'bg-slate-800/50 border border-slate-700/50 text-white hover:border-blue-500/50 hover:bg-blue-500/20' 
                            : 'bg-white border border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50'
                        }`}
                      >
                        {formatTime(slot.startTime)}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Step 3: Confirmação */}
        {step === 3 && (
          <div>
            <button
              onClick={() => setStep(2)}
              className={`flex items-center gap-2 mb-6 ${theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Trocar horário
            </button>

            <h2 className={`text-xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              Confirmar agendamento
            </h2>

            <div className={`p-6 rounded-2xl mb-6 ${
              theme === 'dark' ? 'bg-slate-800/50 border border-slate-700/50' : 'bg-white border border-slate-200 shadow-sm'
            }`}>
              <h3 className={`font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Resumo</h3>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className={theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}>Estabelecimento</span>
                  <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{tenant?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className={theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}>Serviço</span>
                  <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{selectedService?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className={theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}>Data</span>
                  <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                    {selectedDate && new Date(selectedDate + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}>Horário</span>
                  <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                    {selectedSlot && formatTime(selectedSlot.startTime)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}>Duração</span>
                  <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{selectedService?.durationMinutes} min</span>
                </div>
                {selectedService?.price && (
                  <div className={`flex justify-between pt-3 border-t ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'}`}>
                    <span className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Total</span>
                    <span className="font-bold text-blue-500">{formatPrice(selectedService.price)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className={`p-6 rounded-2xl mb-6 ${
              theme === 'dark' ? 'bg-slate-800/50 border border-slate-700/50' : 'bg-white border border-slate-200 shadow-sm'
            }`}>
              <h3 className={`font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Seus dados</h3>
              <div className="space-y-2">
                <p className={theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}>{customer?.name}</p>
                <p className={theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}>{customer?.email}</p>
              </div>
            </div>

            {error && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl mb-6">
                <p className="text-rose-600 text-sm">{error}</p>
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-500 hover:to-indigo-500 transition-all disabled:opacity-50 shadow-lg shadow-blue-500/25"
            >
              {submitting ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Confirmando...
                </span>
              ) : 'Confirmar Agendamento'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

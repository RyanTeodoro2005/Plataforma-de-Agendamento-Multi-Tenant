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
  service: { name: string; durationMinutes: number; price?: number; color?: string };
  tenant: { name: string; phone?: string; slug: string };
}

interface Customer {
  id: string;
  name: string;
  email: string;
}

export default function MeusAgendamentosPage() {
  const { theme } = useTheme();
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingBookingSlug, setPendingBookingSlug] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('customerToken');
    const customerData = localStorage.getItem('customer');

    if (!token) {
      router.push('/cliente/login');
      return;
    }

    if (customerData) {
      setCustomer(JSON.parse(customerData));
    }

    // Verificar se há um agendamento pendente
    const pendingSlug = localStorage.getItem('pendingBookingSlug');
    if (pendingSlug) {
      setPendingBookingSlug(pendingSlug);
    }

    fetchAppointments(token);
  }, [router]);

  const handleContinueBooking = () => {
    if (pendingBookingSlug) {
      localStorage.removeItem('pendingBookingSlug');
      router.push(`/cliente/agendar/${pendingBookingSlug}`);
    }
  };

  const handleDismissPendingBooking = () => {
    localStorage.removeItem('pendingBookingSlug');
    setPendingBookingSlug(null);
  };

  const fetchAppointments = async (token: string) => {
    try {
      const res = await fetch('http://localhost:3001/api/customers/me/appointments', {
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

  const handleCancel = async (id: string) => {
    if (!confirm('Tem certeza que deseja cancelar este agendamento?')) return;

    const token = localStorage.getItem('customerToken');
    try {
      await fetch(`http://localhost:3001/api/customers/me/appointments/${id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchAppointments(token!);
    } catch (error) {
      console.error('Erro:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('customerToken');
    localStorage.removeItem('customer');
    router.push('/cliente/login');
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  };

  const formatFullDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'CONFIRMED': return { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', icon: '✓', label: 'Confirmado' };
      case 'COMPLETED': return { bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200', icon: '✓', label: 'Concluído' };
      case 'CANCELLED': return { bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-200', icon: '✕', label: 'Cancelado' };
      case 'NO_SHOW': return { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200', icon: '!', label: 'Não compareceu' };
      default: return { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200', icon: '○', label: 'Pendente' };
    }
  };

  const upcomingAppointments = appointments.filter(
    (a) => new Date(a.startTime) >= new Date() && a.status === 'CONFIRMED'
  );

  const pastAppointments = appointments.filter(
    (a) => new Date(a.startTime) < new Date() || a.status !== 'CONFIRMED'
  );

  // Extrair estabelecimentos únicos dos agendamentos
  const uniqueTenants = appointments.reduce((acc, apt) => {
    if (!acc.find(t => t.slug === apt.tenant.slug)) {
      acc.push({ name: apt.tenant.name, slug: apt.tenant.slug });
    }
    return acc;
  }, [] as { name: string; slug: string }[]);

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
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

  return (
    <div className={`min-h-screen ${
      theme === 'dark' 
        ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900' 
        : 'bg-gradient-to-br from-slate-50 via-white to-blue-50'
    }`}>
      {/* Header moderno com glassmorphism */}
      <header className={`sticky top-0 z-50 backdrop-blur-xl border-b ${
        theme === 'dark' 
          ? 'bg-slate-800/70 border-slate-700/50' 
          : 'bg-white/70 border-slate-200/50'
      }`}>
        <div className="max-w-5xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-blue-500/25">
                {customer?.name ? getInitials(customer.name) : '?'}
              </div>
              <div>
                <h1 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Olá, {customer?.name?.split(' ')[0]}!</h1>
                <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Gerencie seus agendamentos</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                onClick={handleLogout}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                  theme === 'dark' 
                    ? 'text-slate-400 hover:text-white hover:bg-slate-700/50' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="hidden sm:inline font-medium">Sair</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* Card para fazer agendamento - aparece quando veio de um link */}
        {pendingBookingSlug && (
          <section className="mb-10">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 p-8 shadow-2xl shadow-blue-500/25">
              <div className="absolute inset-0 opacity-20" style={{backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.3) 1px, transparent 1px)', backgroundSize: '20px 20px'}}></div>
              <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="flex-1">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 rounded-full text-white/90 text-sm font-medium mb-4">
                    <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
                    Pronto para agendar
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">Faça seu agendamento</h2>
                  <p className="text-blue-100 text-lg">Escolha o serviço e horário que melhor se encaixa na sua rotina</p>
                </div>
                <button
                  onClick={handleContinueBooking}
                  className="group flex items-center gap-3 px-8 py-4 bg-white text-blue-600 rounded-2xl font-semibold text-lg hover:bg-blue-50 transition-all shadow-xl hover:shadow-2xl hover:-translate-y-0.5"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Agendar Agora
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Estabelecimentos que o cliente já usou */}
        {!pendingBookingSlug && uniqueTenants.length > 0 && (
          <section className="mb-10">
            <div className="flex items-center gap-3 mb-6">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${theme === 'dark' ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
                <svg className={`w-5 h-5 ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Agendar Novamente</h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {uniqueTenants.map((tenant) => (
                <Link
                  key={tenant.slug}
                  href={`/cliente/agendar/${tenant.slug}`}
                  className={`group relative overflow-hidden rounded-2xl p-6 transition-all hover:-translate-y-1 ${
                    theme === 'dark' 
                      ? 'bg-gradient-to-br from-slate-800 to-slate-800/50 border border-slate-700/50 hover:border-blue-500/50' 
                      : 'bg-white border border-slate-200 hover:border-blue-300 shadow-sm hover:shadow-lg'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
                      <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <h3 className={`font-semibold text-lg ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{tenant.name}</h3>
                      <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Clique para agendar</p>
                    </div>
                    <svg className={`w-5 h-5 group-hover:translate-x-1 transition-transform ${theme === 'dark' ? 'text-slate-400' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Mensagem quando não tem estabelecimentos e não tem pendente */}
        {!pendingBookingSlug && uniqueTenants.length === 0 && appointments.length === 0 && (
          <section className="mb-10">
            <div className={`rounded-2xl p-8 text-center ${
              theme === 'dark' ? 'bg-slate-800/50 border border-slate-700/50' : 'bg-white border border-slate-200'
            }`}>
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 ${
                theme === 'dark' ? 'bg-slate-700/50' : 'bg-slate-100'
              }`}>
                <svg className={`w-8 h-8 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
              </div>
              <h3 className={`text-lg font-semibold mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Nenhum agendamento ainda</h3>
              <p className={`mb-4 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                Para fazer um agendamento, você precisa acessar o link compartilhado pelo estabelecimento.
              </p>
              <div className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-slate-700/50' : 'bg-blue-50'}`}>
                <p className={`text-sm ${theme === 'dark' ? 'text-slate-300' : 'text-blue-700'}`}>
                  <strong>Como funciona:</strong> O estabelecimento compartilha um link único (ex: localhost:3000/agendar/nome-do-estabelecimento). 
                  Ao acessar esse link, você será direcionado para fazer o agendamento.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Próximos agendamentos */}
        <section className="mb-10">
          <div className="flex items-center gap-3 mb-6">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${theme === 'dark' ? 'bg-emerald-500/20' : 'bg-emerald-100'}`}>
              <svg className={`w-5 h-5 ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Próximos Agendamentos</h2>
          </div>

          {upcomingAppointments.length === 0 ? (
            <div className={`rounded-3xl shadow-sm p-12 text-center ${
              theme === 'dark' 
                ? 'bg-slate-800/50 border border-slate-700/50' 
                : 'bg-white border border-slate-200/50'
            }`}>
              <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 ${
                theme === 'dark' ? 'bg-slate-700/50' : 'bg-gradient-to-br from-slate-100 to-slate-200'
              }`}>
                <svg className={`w-10 h-10 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className={`text-xl font-semibold mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Nenhum agendamento futuro</h3>
              <p className={`max-w-sm mx-auto ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                {uniqueTenants.length > 0 
                  ? 'Escolha um estabelecimento acima para fazer um novo agendamento.'
                  : 'Acesse o link de um estabelecimento para fazer seu primeiro agendamento.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {upcomingAppointments.map((apt) => {
                const status = getStatusConfig(apt.status);
                return (
                  <div key={apt.id} className="group bg-white rounded-2xl shadow-sm border border-slate-200/50 p-6 hover:shadow-lg hover:border-slate-300/50 transition-all">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      {/* Data visual */}
                      <div className="flex-shrink-0 w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex flex-col items-center justify-center text-white shadow-lg shadow-blue-500/25">
                        <span className="text-2xl font-bold">{new Date(apt.startTime).getDate()}</span>
                        <span className="text-xs uppercase opacity-90">{new Date(apt.startTime).toLocaleDateString('pt-BR', { month: 'short' })}</span>
                      </div>
                      
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium ${status.bg} ${status.text} border ${status.border}`}>
                            {status.label}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 truncate">{apt.service.name}</h3>
                        <p className="text-slate-500 flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                          </svg>
                          {apt.tenant.name}
                        </p>
                        <p className="text-slate-500 flex items-center gap-2 mt-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {formatTime(apt.startTime)} - {formatTime(apt.endTime)}
                        </p>
                      </div>

                      {/* Ações */}
                      <div className="flex sm:flex-col gap-2">
                        <button
                          onClick={() => handleCancel(apt.id)}
                          className="flex-1 sm:flex-none px-4 py-2.5 text-sm font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition-colors"
                        >
                          Cancelar
                        </button>
                        <Link
                          href={`/cliente/agendar/${apt.tenant.slug}`}
                          className="flex-1 sm:flex-none px-4 py-2.5 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-xl hover:bg-blue-100 transition-colors text-center"
                        >
                          Reagendar
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Histórico */}
        {pastAppointments.length > 0 && (
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${theme === 'dark' ? 'bg-slate-700/50' : 'bg-slate-100'}`}>
                <svg className={`w-5 h-5 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Histórico</h2>
            </div>
            
            <div className={`rounded-2xl shadow-sm border divide-y ${
              theme === 'dark' 
                ? 'bg-slate-800/50 border-slate-700/50 divide-slate-700/50' 
                : 'bg-white border-slate-200/50 divide-slate-100'
            }`}>
              {pastAppointments.map((apt) => {
                const status = getStatusConfig(apt.status);
                return (
                  <div key={apt.id} className={`p-5 transition-colors ${
                    theme === 'dark' ? 'hover:bg-slate-700/30' : 'hover:bg-slate-50/50'
                  }`}>
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-medium ${
                        theme === 'dark' ? 'bg-slate-700/50 text-slate-400' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {new Date(apt.startTime).getDate()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{apt.service.name}</span>
                          <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${status.bg} ${status.text}`}>
                            {status.label}
                          </span>
                        </div>
                        <p className={`text-sm truncate ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                          {apt.tenant.name} • {formatFullDate(apt.startTime)} às {formatTime(apt.startTime)}
                        </p>
                      </div>
                      <Link
                        href={`/cliente/agendar/${apt.tenant.slug}`}
                        className="hidden sm:flex items-center gap-1 text-sm text-blue-500 hover:text-blue-400 font-medium"
                      >
                        Agendar novamente
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTheme, ThemeToggle } from '@/contexts/ThemeContext';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface Tenant {
  id: string;
  name: string;
  slug: string;
}

export default function DashboardPage() {
  const { theme } = useTheme();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    const tenantData = localStorage.getItem('tenant');

    if (!token) {
      router.push('/login');
      return;
    }

    if (userData) setUser(JSON.parse(userData));
    if (tenantData) setTenant(JSON.parse(tenantData));
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('tenant');
    router.push('/login');
  };

  if (!user || !tenant) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${theme === 'dark' ? 'bg-slate-900' : 'bg-slate-50'}`}>
        <div className="flex flex-col items-center gap-4">
          <div className={`w-12 h-12 border-4 rounded-full animate-spin ${theme === 'dark' ? 'border-slate-700 border-t-blue-500' : 'border-slate-300 border-t-blue-500'}`}></div>
          <p className={`font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-slate-900' : 'bg-slate-50'}`}>
      {/* Header */}
      <header className={`backdrop-blur-xl border-b sticky top-0 z-50 ${
        theme === 'dark' 
          ? 'bg-slate-800/50 border-slate-700/50' 
          : 'bg-white/80 border-slate-200'
      }`}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white font-bold shadow-lg shadow-blue-500/25">
              {tenant.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{tenant.name}</h1>
              <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>Olá, {user.name}</p>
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
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Painel de Controle</h2>
          <p className={theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}>Gerencie seu negócio de forma simples e eficiente</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card - Agendamentos */}
          <Link href="/dashboard/agendamentos" className={`group backdrop-blur-sm rounded-2xl border p-6 transition-all ${
            theme === 'dark' 
              ? 'bg-slate-800/50 border-slate-700/50 hover:border-blue-500/50 hover:bg-slate-800' 
              : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-lg'
          }`}>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center group-hover:bg-blue-500/30 transition-colors">
                <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h3 className={`font-semibold group-hover:text-blue-500 transition-colors ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Agendamentos</h3>
                <p className={`text-sm ${theme === 'dark' ? 'text-slate-500' : 'text-slate-500'}`}>Gerencie sua agenda</p>
              </div>
            </div>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              Visualize, crie e gerencie todos os seus agendamentos.
            </p>
          </Link>

          {/* Card - Serviços */}
          <Link href="/dashboard/servicos" className={`group backdrop-blur-sm rounded-2xl border p-6 transition-all ${
            theme === 'dark' 
              ? 'bg-slate-800/50 border-slate-700/50 hover:border-emerald-500/50 hover:bg-slate-800' 
              : 'bg-white border-slate-200 hover:border-emerald-300 hover:shadow-lg'
          }`}>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center group-hover:bg-emerald-500/30 transition-colors">
                <svg className="w-6 h-6 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <div>
                <h3 className={`font-semibold group-hover:text-emerald-500 transition-colors ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Serviços</h3>
                <p className={`text-sm ${theme === 'dark' ? 'text-slate-500' : 'text-slate-500'}`}>Configure seus serviços</p>
              </div>
            </div>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              Adicione e edite os serviços que você oferece.
            </p>
          </Link>

          {/* Card - Clientes */}
          <Link href="/dashboard/clientes" className={`group backdrop-blur-sm rounded-2xl border p-6 transition-all ${
            theme === 'dark' 
              ? 'bg-slate-800/50 border-slate-700/50 hover:border-purple-500/50 hover:bg-slate-800' 
              : 'bg-white border-slate-200 hover:border-purple-300 hover:shadow-lg'
          }`}>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center group-hover:bg-purple-500/30 transition-colors">
                <svg className="w-6 h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <h3 className={`font-semibold group-hover:text-purple-500 transition-colors ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Clientes</h3>
                <p className={`text-sm ${theme === 'dark' ? 'text-slate-500' : 'text-slate-500'}`}>Base de clientes</p>
              </div>
            </div>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              Veja o histórico de todos os seus clientes.
            </p>
          </Link>

          {/* Card - Horários */}
          <Link href="/dashboard/horarios" className={`group backdrop-blur-sm rounded-2xl border p-6 transition-all ${
            theme === 'dark' 
              ? 'bg-slate-800/50 border-slate-700/50 hover:border-amber-500/50 hover:bg-slate-800' 
              : 'bg-white border-slate-200 hover:border-amber-300 hover:shadow-lg'
          }`}>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center group-hover:bg-amber-500/30 transition-colors">
                <svg className="w-6 h-6 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className={`font-semibold group-hover:text-amber-500 transition-colors ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Horários</h3>
                <p className={`text-sm ${theme === 'dark' ? 'text-slate-500' : 'text-slate-500'}`}>Disponibilidade</p>
              </div>
            </div>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              Configure seus horários de funcionamento.
            </p>
          </Link>

          {/* Card - Link de Agendamento */}
          <div className="bg-gradient-to-br from-blue-600/20 to-indigo-600/20 backdrop-blur-sm rounded-2xl border border-blue-500/30 p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-blue-500/30 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
              </div>
              <div>
                <h3 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Seu Link</h3>
                <p className="text-sm text-blue-500/70">Compartilhe com clientes</p>
              </div>
            </div>
            <div className={`rounded-xl p-3 mb-4 border ${theme === 'dark' ? 'bg-slate-900/50 border-slate-700/50' : 'bg-white border-blue-200'}`}>
              <code className="text-sm text-blue-500 break-all">
                localhost:3000/agendar/{tenant.slug}
              </code>
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(`http://localhost:3000/agendar/${tenant.slug}`)}
              className="flex items-center gap-2 text-sm text-blue-500 hover:text-blue-400 font-medium transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copiar link
            </button>
          </div>

          {/* Card - Configurações */}
          <Link href="/dashboard/configuracoes" className={`group backdrop-blur-sm rounded-2xl border p-6 transition-all ${
            theme === 'dark' 
              ? 'bg-slate-800/50 border-slate-700/50 hover:border-slate-500/50 hover:bg-slate-800' 
              : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-lg'
          }`}>
            <div className="flex items-center gap-4 mb-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${theme === 'dark' ? 'bg-slate-600/30 group-hover:bg-slate-600/50' : 'bg-slate-100 group-hover:bg-slate-200'}`}>
                <svg className={`w-6 h-6 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <h3 className={`font-semibold transition-colors ${theme === 'dark' ? 'text-white group-hover:text-slate-300' : 'text-slate-900 group-hover:text-slate-700'}`}>Configurações</h3>
                <p className={`text-sm ${theme === 'dark' ? 'text-slate-500' : 'text-slate-500'}`}>Personalize</p>
              </div>
            </div>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
              Configure notificações, integrações e mais.
            </p>
          </Link>
        </div>
      </main>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  BookOpenCheck,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Plus,
  School as SchoolIcon,
  Settings,
  X,
} from 'lucide-react';
import { OptionsProvider } from '@/components/OptionsContext';
import { QuickDemandModal } from '@/components/QuickDemandModal';
import { authApi, clearAuthSession, getStoredUser, getToken, updateStoredUser } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { User } from '@/lib/types';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/demandas', label: 'Demandas', icon: ClipboardList },
  { href: '/sacs', label: 'SACs Abertos', icon: Mail },
  { href: '/escolas', label: 'Escolas & Contatos', icon: SchoolIcon },
  { href: '/conhecimento', label: 'Meu Guia DIE', icon: BookOpen },
  { href: '/configuracoes', label: 'Configurações', icon: Settings },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickModalOpen, setQuickModalOpen] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace('/login');
      return;
    }
    setUser(getStoredUser());
    setReady(true);
  }, [router]);

  const { data: me } = useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: () => authApi.me(),
    enabled: ready && Boolean(getToken()),
    staleTime: 5 * 60 * 1000,
    initialData: () => getStoredUser() ?? undefined,
  });

  useEffect(() => {
    if (me) {
      setUser(me);
      updateStoredUser(me);
    }
  }, [me]);

  const handleLogout = () => {
    queryClient.clear();
    clearAuthSession();
    router.replace('/login');
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Carregando DIE Hub...
      </div>
    );
  }

  return (
    <OptionsProvider>
      <div className="flex min-h-screen bg-slate-50">
        {/* Sidebar Desktop (fixa na tela sem precisar scrollar para ver o perfil/rodapé) */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-900 text-slate-100 lg:sticky lg:top-0 lg:flex lg:h-screen">
          <div className="flex shrink-0 items-center gap-3 border-b border-slate-800 px-5 py-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
              <BookOpenCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-bold leading-tight">DIE Hub</p>
              <p className="truncate text-[11px] text-slate-400">DIE • SEDUC Feira de Santana</p>
            </div>
          </div>

          <div className="shrink-0 p-4">
            <button
              type="button"
              onClick={() => setQuickModalOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-500"
            >
              <Plus className="h-4 w-4" />
              Registro Rápido
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-3">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="shrink-0 border-t border-slate-800 p-4">
            <div className="mb-3 truncate text-xs text-slate-400">
              <p className="truncate font-semibold text-slate-200">{user?.name || 'Técnico DIE'}</p>
              <p className="truncate">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              Sair
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Topbar Mobile */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="font-bold text-slate-900">DIE Hub</span>
            </div>

            <button
              type="button"
              onClick={() => setQuickModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              Registro Rápido
            </button>
          </header>

          {/* Drawer Mobile */}
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-40 flex lg:hidden">
              <div
                className="fixed inset-0 bg-slate-900/50"
                onClick={() => setMobileMenuOpen(false)}
              />
              <div className="relative z-50 flex h-full w-64 flex-col bg-slate-900 p-4 text-slate-100">
                <div className="mb-6 flex shrink-0 items-center justify-between">
                  <span className="text-base font-bold">DIE Hub</span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="flex-1 space-y-1 overflow-y-auto">
                  {NAV_ITEMS.map((item) => {
                    const active =
                      item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                          active ? 'bg-slate-800 text-white' : 'text-slate-300'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
                <div className="shrink-0 border-t border-slate-800 pt-3">
                  <div className="mb-2 truncate text-xs text-slate-400">
                    <p className="truncate font-semibold text-slate-200">
                      {user?.name || 'Técnico DIE'}
                    </p>
                    <p className="truncate">{user?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs text-slate-300 hover:bg-slate-800"
                  >
                    <LogOut className="h-4 w-4" />
                    Sair
                  </button>
                </div>
              </div>
            </div>
          )}

          <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
        </div>

        <QuickDemandModal open={quickModalOpen} onClose={() => setQuickModalOpen(false)} />
      </div>
    </OptionsProvider>
  );
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Mail,
  UserCheck,
  X,
} from 'lucide-react';
import { useOptions } from '@/components/OptionsContext';
import {
  DemandPriorityBadge,
  DemandStatusBadge,
  SacStatusBadge,
} from '@/components/StatusBadge';
import { dashboardApi } from '@/lib/api';
import {
  formatDate,
  getLocalTodayDateString,
  type DashboardSummary,
} from '@/lib/types';

export default function DashboardPage() {
  const { getLabel } = useOptions();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const requestIdRef = useRef(0);

  const loadSummary = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setRefreshing(true);
    try {
      setError('');
      const data = await dashboardApi.getSummary({
        from: fromDate || undefined,
        to: toDate || undefined,
      });
      if (reqId === requestIdRef.current) {
        setSummary(data);
      }
    } catch (err) {
      if (reqId === requestIdRef.current) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar indicadores.');
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [fromDate, toDate]);

  const applyPreset = (preset: 'ALL' | 'TODAY' | '7D' | '30D' | 'MONTH') => {
    const todayStr = getLocalTodayDateString();
    if (preset === 'ALL') {
      setFromDate('');
      setToDate('');
      return;
    }
    if (preset === 'TODAY') {
      setFromDate(todayStr);
      setToDate(todayStr);
      return;
    }
    if (preset === 'MONTH') {
      setFromDate(`${todayStr.slice(0, 7)}-01`);
      setToDate(todayStr);
      return;
    }
    const days = preset === '7D' ? 6 : 29;
    const d = new Date();
    d.setDate(d.getDate() - days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    setFromDate(`${y}-${m}-${day}`);
    setToDate(todayStr);
  };

  useEffect(() => {
    loadSummary();
    const handler = () => loadSummary();
    window.addEventListener('die-hub:demand-created', handler);
    return () => window.removeEventListener('die-hub:demand-created', handler);
  }, [loadSummary]);

  if (loading) {
    return <p className="text-sm text-slate-500">Carregando resumo do dia...</p>;
  }

  if (error || !summary) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error || 'Não foi possível carregar o dashboard.'}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Painel do Técnico — DIE</h1>
          <p className="text-sm text-slate-500">
            Acompanhamento de demandas dos Anos Iniciais, validações, SACs e consultas rápidas.
          </p>
        </div>
        <Link
          href="/escolas"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          {summary.schoolsCount} escolas cadastradas
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Filtro de Período */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Calendar className="h-3.5 w-3.5 text-brand-600" />
            Período:
          </span>
          <button
            type="button"
            onClick={() => applyPreset('ALL')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              !fromDate && !toDate
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Todo o período
          </button>
          <button
            type="button"
            onClick={() => applyPreset('TODAY')}
            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            Hoje
          </button>
          <button
            type="button"
            onClick={() => applyPreset('7D')}
            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            Últimos 7 dias
          </button>
          <button
            type="button"
            onClick={() => applyPreset('30D')}
            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            Últimos 30 dias
          </button>
          <button
            type="button"
            onClick={() => applyPreset('MONTH')}
            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            Este mês
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            De
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            Até
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
            />
          </label>
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => applyPreset('ALL')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" />
              Limpar
            </button>
          )}
          {refreshing && (
            <span className="text-xs font-medium text-brand-600">Atualizando...</span>
          )}
        </div>
      </div>

      {/* KPIs */}
      <div
        className={`grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-4 ${
          refreshing ? 'opacity-65' : ''
        }`}
      >
        <Link
          href="/demandas"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Demandas em aberto
            </span>
            <ClipboardList className="h-5 w-5 text-brand-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{summary.activeDemandsCount}</p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.countsByStatus.RESOLVED} já resolvidas
          </p>
        </Link>

        <Link
          href="/demandas?status=WAITING_BOSS"
          className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 shadow-sm transition hover:border-amber-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-amber-800">
              Aguardando chefia
            </span>
            <UserCheck className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-amber-950">
            {summary.countsByStatus.WAITING_BOSS}
          </p>
          <p className="mt-1 text-xs text-amber-700">Pendentes de validação</p>
        </Link>

        <Link
          href="/sacs"
          className="rounded-2xl border border-purple-200 bg-purple-50/50 p-5 shadow-sm transition hover:border-purple-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-purple-800">
              SACs pendentes
            </span>
            <Mail className="h-5 w-5 text-purple-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-purple-950">{summary.pendingSacCount}</p>
          <p className="mt-1 text-xs text-purple-700">E-mails aguardando retorno</p>
        </Link>

        <Link
          href="/demandas?status=RESOLVED"
          className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 shadow-sm transition hover:border-emerald-300"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
              Demandas resolvidas
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-emerald-950">
            {summary.countsByStatus.RESOLVED}
          </p>
          <p className="mt-1 text-xs text-emerald-700">Atendimentos concluídos</p>
        </Link>
      </div>

      {/* Demandas recentes & Consulta Rápida */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ClipboardList className="h-4 w-4 text-brand-600" />
              Demandas recentes em aberto
            </h2>
            <Link href="/demandas" className="text-xs font-semibold text-brand-600 hover:underline">
              Ver todas
            </Link>
          </div>

          {summary.recentActiveDemands.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
              Nenhuma demanda em aberto no momento.
            </p>
          ) : (
            <div className="space-y-3">
              {summary.recentActiveDemands.map((d) => (
                <Link
                  key={d.id}
                  href={`/demandas/${d.id}`}
                  className="block rounded-xl border border-slate-200 p-3.5 transition hover:border-brand-300 hover:bg-slate-50"
                >
                  <p className="font-semibold text-slate-900">{d.title}</p>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <DemandPriorityBadge priority={d.priority} />
                    {!(d.hasSac && d.status === 'SAC_OPENED') && (
                      <DemandStatusBadge status={d.status} />
                    )}
                    <SacStatusBadge hasSac={d.hasSac} sacStatus={d.sacStatus} />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span>{d.school?.name || 'Geral / Sem escola'}</span>
                    <span>•</span>
                    <span>
                      {d.requesterName} ({getLabel('REQUESTER_TYPE', d.requesterType)})
                    </span>
                    <span>•</span>
                    <span>Contato em {formatDate(d.contactedAt)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Bookmark className="h-4 w-4 text-brand-600" />
              Consulta rápida (Fixados)
            </h2>
            <Link
              href="/conhecimento"
              className="text-xs font-semibold text-brand-600 hover:underline"
            >
              Abrir guia
            </Link>
          </div>

          {summary.pinnedArticles.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
              Fixe regras importantes no Meu Guia DIE (ex: data de corte 31/03) para consultá-las
              aqui.
            </p>
          ) : (
            <div className="space-y-2.5">
              {summary.pinnedArticles.map((art) => (
                <Link
                  key={art.id}
                  href={`/conhecimento/${art.id}`}
                  className="block rounded-xl border border-slate-200 p-3 transition hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                    {getLabel('KNOWLEDGE_CATEGORY', art.category)}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">{art.title}</p>
                  {art.referenceCode && (
                    <p className="mt-0.5 text-xs text-slate-500">{art.referenceCode}</p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Filas rápidas: Chefia e SAC */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-amber-800">
            Fila: Aguardando validação da chefia
          </h2>
          {summary.waitingBoss.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhuma demanda aguardando validação.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.waitingBoss.map((d) => (
                <Link
                  key={d.id}
                  href={`/demandas/${d.id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-semibold text-slate-900">{d.title}</p>
                    <p className="truncate text-xs text-slate-500">
                      {d.school?.name || 'Geral'} • {d.requesterName}
                    </p>
                  </div>
                  <DemandPriorityBadge priority={d.priority} />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-purple-800">
              Fila: SACs abertos (e-mails pendentes)
            </h2>
            <Link href="/sacs" className="text-xs font-semibold text-purple-700 hover:underline">
              Ver todos
            </Link>
          </div>
          {summary.pendingSac.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum SAC pendente no momento.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.pendingSac.map((d) => (
                <Link
                  key={d.id}
                  href={`/demandas/${d.id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {d.sacEmailSubject || d.title}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {d.school?.name || 'Geral'} • Enviado em{' '}
                      {formatDate(d.sacEmailSentAt || d.contactedAt)}
                    </p>
                  </div>
                  <SacStatusBadge hasSac={d.hasSac} sacStatus={d.sacStatus} />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

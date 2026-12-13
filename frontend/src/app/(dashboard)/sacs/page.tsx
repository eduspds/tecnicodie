'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Calendar, CheckCircle2, Mail, Plus, Search } from 'lucide-react';
import { QuickDemandModal } from '@/components/QuickDemandModal';
import { ResolveSacModal } from '@/components/ResolveSacModal';
import { SacStatusBadge } from '@/components/StatusBadge';
import { demandsApi, schoolsApi } from '@/lib/api';
import {
  SAC_STATUS_LABELS,
  formatDate,
  type Demand,
  type SacStatus,
  type School,
} from '@/lib/types';

export default function SacsPage() {
  const [demands, setDemands] = useState<Demand[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [resolveSacTarget, setResolveSacTarget] = useState<Demand | null>(null);
  const [resolvingSac, setResolvingSac] = useState(false);

  const [sacStatusFilter, setSacStatusFilter] = useState<'ALL' | 'PENDING' | 'RESOLVED'>('ALL');
  const [schoolFilter, setSchoolFilter] = useState('');
  const [search, setSearch] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sacDemands, schoolsList] = await Promise.all([
        demandsApi.list({ hasSac: 'true' }),
        schoolsApi.list(),
      ]);
      setDemands(sacDemands);
      setSchools(schoolsList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener('die-hub:demand-created', handler);
    return () => window.removeEventListener('die-hub:demand-created', handler);
  }, [loadData]);

  const counts = useMemo(() => {
    const pending = demands.filter(
      (d) => d.sacStatus === 'PENDING' || d.sacStatus === 'IN_ANALYSIS',
    ).length;
    const resolved = demands.filter((d) => d.sacStatus === 'RESOLVED').length;
    return { total: demands.length, pending, resolved };
  }, [demands]);

  const filteredDemands = useMemo(() => {
    const term = search.trim().toLowerCase();
    return demands.filter((d) => {
      const normalizedStatus = d.sacStatus === 'IN_ANALYSIS' ? 'PENDING' : d.sacStatus;
      if (sacStatusFilter !== 'ALL' && normalizedStatus !== sacStatusFilter) return false;
      if (schoolFilter && d.schoolId !== schoolFilter) return false;
      if (term) {
        const haystack = [
          d.sacEmailSubject,
          d.title,
          d.description,
          d.sacNotes,
          d.sacResolutionResponse,
          d.requesterName,
          d.school?.name,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [demands, sacStatusFilter, schoolFilter, search]);

  const handleSacStatusChange = async (demand: Demand, nextSacStatus: SacStatus) => {
    if (nextSacStatus === 'RESOLVED') {
      setResolveSacTarget(demand);
      return;
    }
    await demandsApi.update(demand.id, {
      hasSac: true,
      sacStatus: nextSacStatus,
    });
    await loadData();
  };

  const handleConfirmResolveSac = async (data: {
    sacResolvedAt: string;
    sacResolutionResponse: string;
  }) => {
    if (!resolveSacTarget) return;
    setResolvingSac(true);
    try {
      await demandsApi.update(resolveSacTarget.id, {
        hasSac: true,
        sacStatus: 'RESOLVED',
        sacResolvedAt: data.sacResolvedAt,
        sacResolutionResponse: data.sacResolutionResponse,
      });
      setResolveSacTarget(null);
      await loadData();
    } finally {
      setResolvingSac(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">SACs Abertos</h1>
          <p className="text-sm text-slate-500">
            Controle de e-mails enviados ao suporte para bugs e ocorrências fora do controle
            administrativo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-purple-800"
        >
          <Plus className="h-4 w-4" />
          Registrar SAC
        </button>
      </div>

      {/* 3 Cards de Filtro: Todos, Pendentes e Finalizados */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setSacStatusFilter('ALL')}
          className={`rounded-2xl border p-4 text-left transition ${
            sacStatusFilter === 'ALL'
              ? 'border-slate-900 bg-slate-900 text-white'
              : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide opacity-75">Todos os SACs</p>
          <p className="mt-1.5 text-2xl font-bold">{counts.total}</p>
        </button>

        <button
          type="button"
          onClick={() => setSacStatusFilter('PENDING')}
          className={`rounded-2xl border p-4 text-left transition ${
            sacStatusFilter === 'PENDING'
              ? 'border-rose-600 bg-rose-600 text-white'
              : 'border-rose-200 bg-rose-50/60 text-rose-950 hover:border-rose-300'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide opacity-80">Pendentes</p>
          <p className="mt-1.5 text-2xl font-bold">{counts.pending}</p>
        </button>

        <button
          type="button"
          onClick={() => setSacStatusFilter('RESOLVED')}
          className={`rounded-2xl border p-4 text-left transition ${
            sacStatusFilter === 'RESOLVED'
              ? 'border-emerald-600 bg-emerald-600 text-white'
              : 'border-emerald-200 bg-emerald-50/60 text-emerald-950 hover:border-emerald-300'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide opacity-80">Finalizados</p>
          <p className="mt-1.5 text-2xl font-bold">{counts.resolved}</p>
        </button>
      </div>

      {/* Busca e Escola */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por assunto do e-mail, título da demanda, escola ou resposta do suporte..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-purple-500 focus:outline-none"
          />
        </div>

        <select
          value={schoolFilter}
          onChange={(e) => setSchoolFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Todas as escolas</option>
          {schools.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Lista de SACs */}
      {loading ? (
        <p className="text-sm text-slate-500">Carregando SACs...</p>
      ) : filteredDemands.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Mail className="mx-auto h-8 w-8 text-purple-300" />
          <p className="mt-2 text-sm font-medium text-slate-700">
            Nenhum SAC encontrado para os filtros selecionados.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-purple-700 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-800"
          >
            <Plus className="h-4 w-4" />
            Registrar novo SAC
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDemands.map((d) => {
            const normalizedStatus: SacStatus =
              d.sacStatus === 'IN_ANALYSIS' || d.sacStatus === 'NONE' ? 'PENDING' : d.sacStatus;

            return (
              <div
                key={d.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-purple-300"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div className="min-w-0 flex-1 space-y-2">
                    {/* Linha 1: Título */}
                    <Link
                      href={`/demandas/${d.id}`}
                      className="block break-words text-base font-bold text-slate-900 hover:text-purple-700"
                    >
                      {d.sacEmailSubject || d.title}
                    </Link>

                    {/* Linha 2: Tags sempre alinhadas aqui */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SacStatusBadge
                        hasSac={d.hasSac}
                        sacStatus={normalizedStatus}
                        showPrefix={true}
                      />
                      {d.status === 'RESOLVED' && (
                        <span className="inline-flex items-center whitespace-nowrap rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          Demanda arquivada
                        </span>
                      )}
                    </div>

                    {d.sacEmailSubject && d.sacEmailSubject !== d.title && (
                      <p className="text-xs font-medium text-slate-600">
                        Demanda vinculada: <span className="text-slate-800">{d.title}</span>
                      </p>
                    )}

                    {d.sacNotes ? (
                      <p className="text-sm text-slate-600">{d.sacNotes}</p>
                    ) : (
                      <p className="line-clamp-2 text-sm text-slate-600">{d.description}</p>
                    )}

                    {normalizedStatus === 'RESOLVED' &&
                      (d.sacResolutionResponse || d.sacResolvedAt) && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950">
                          {d.sacResolvedAt && (
                            <p className="font-semibold">
                              Finalizado em {formatDate(d.sacResolvedAt)}
                            </p>
                          )}
                          {d.sacResolutionResponse && (
                            <p className="mt-0.5">
                              <span className="font-semibold">Resposta do suporte:</span>{' '}
                              {d.sacResolutionResponse}
                            </p>
                          )}
                        </div>
                      )}

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {d.school?.name || 'Geral / Sem escola'}
                      </span>
                      <span>•</span>
                      <span>Solicitante: {d.requesterName}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        E-mail enviado em {formatDate(d.sacEmailSentAt || d.contactedAt)}
                      </span>
                    </div>
                  </div>

                  {/* Ações: Abrir demanda SEMPRE antes de Finalizar SAC */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <select
                      value={normalizedStatus}
                      disabled={d.status === 'RESOLVED'}
                      onChange={(e) => handleSacStatusChange(d, e.target.value as SacStatus)}
                      title={
                        d.status === 'RESOLVED'
                          ? 'Demanda arquivada — reabra a demanda para alterar'
                          : undefined
                      }
                      className="rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-xs font-semibold text-purple-900 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="PENDING">SAC: {SAC_STATUS_LABELS.PENDING}</option>
                      <option value="RESOLVED">SAC: {SAC_STATUS_LABELS.RESOLVED}</option>
                    </select>

                    <Link
                      href={`/demandas/${d.id}`}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Abrir demanda
                    </Link>

                    {normalizedStatus !== 'RESOLVED' && d.status !== 'RESOLVED' && (
                      <button
                        type="button"
                        onClick={() => setResolveSacTarget(d)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Finalizar SAC
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <QuickDemandModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={loadData}
        defaultHasSac={true}
      />

      <ResolveSacModal
        open={Boolean(resolveSacTarget)}
        sacTitle={resolveSacTarget?.sacEmailSubject || resolveSacTarget?.title || ''}
        initialResolvedAt={resolveSacTarget?.sacResolvedAt}
        initialResponse={resolveSacTarget?.sacResolutionResponse}
        submitting={resolvingSac}
        onClose={() => setResolveSacTarget(null)}
        onConfirm={handleConfirmResolveSac}
      />
    </div>
  );
}

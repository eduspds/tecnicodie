'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Archive, CheckCircle2, Columns3, List, Plus, RotateCcw, Search } from 'lucide-react';
import { useOptions } from '@/components/OptionsContext';
import { Pagination } from '@/components/Pagination';
import { QuickDemandModal } from '@/components/QuickDemandModal';
import { ResolveDemandModal } from '@/components/ResolveDemandModal';
import {
  DemandPriorityBadge,
  DemandStatusBadge,
  SacStatusBadge,
} from '@/components/StatusBadge';
import { demandsApi, schoolsApi } from '@/lib/api';
import {
  formatDate,
  type Demand,
  type DemandCategory,
  type DemandStatus,
  type SchoolOption,
} from '@/lib/types';
import { useDebouncedValue } from '@/lib/useDebouncedValue';

const DEMANDS_LIST_LIMIT = 15;
const DEMANDS_KANBAN_LIMIT = 100;

function DemandasContent() {
  const searchParams = useSearchParams();
  const initialStatusParam = (searchParams.get('status') as DemandStatus | null) || '';
  const initialSacPending = searchParams.get('sacPending') === 'true';

  const { getGroup, getLabel } = useOptions();
  const statusOptions = getGroup('DEMAND_STATUS');
  const activeStatusOptions = useMemo(
    () => statusOptions.filter((opt) => opt.value !== 'RESOLVED'),
    [statusOptions],
  );
  const categoryOptions = getGroup('DEMAND_CATEGORY');

  const [tab, setTab] = useState<'active' | 'archived'>(
    initialStatusParam === 'RESOLVED' ? 'archived' : 'active',
  );
  const [view, setView] = useState<'list' | 'kanban'>('list');
  const [demands, setDemands] = useState<Demand[]>([]);
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [tabCounts, setTabCounts] = useState<{ active: number; archived: number }>({
    active: 0,
    archived: 0,
  });
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const requestIdRef = useRef(0);

  const [resolveTarget, setResolveTarget] = useState<Demand | null>(null);
  const [resolving, setResolving] = useState(false);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [statusFilter, setStatusFilter] = useState<DemandStatus | ''>(
    initialStatusParam && initialStatusParam !== 'RESOLVED' ? initialStatusParam : '',
  );
  const [categoryFilter, setCategoryFilter] = useState<DemandCategory | ''>('');
  const [schoolFilter, setSchoolFilter] = useState('');
  const [onlyPendingSac, setOnlyPendingSac] = useState(initialSacPending);

  const effectiveLimit =
    tab === 'active' && view === 'kanban' ? DEMANDS_KANBAN_LIMIT : DEMANDS_LIST_LIMIT;

  useEffect(() => {
    schoolsApi
      .options()
      .then(setSchools)
      .catch(() => {});
  }, []);

  const loadData = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setFetching(true);
    try {
      const res = await demandsApi.list({
        archived: tab === 'archived' ? 'true' : 'false',
        status: tab === 'active' && statusFilter ? statusFilter : undefined,
        category: categoryFilter || undefined,
        schoolId: schoolFilter || undefined,
        sacPending: onlyPendingSac ? 'true' : undefined,
        search: debouncedSearch || undefined,
        page: tab === 'active' && view === 'kanban' ? 1 : page,
        limit: effectiveLimit,
      });

      if (reqId !== requestIdRef.current) return;
      setDemands(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
      if (res.tabCounts) {
        setTabCounts(res.tabCounts);
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
        setFetching(false);
      }
    }
  }, [
    tab,
    view,
    statusFilter,
    categoryFilter,
    schoolFilter,
    onlyPendingSac,
    debouncedSearch,
    page,
    effectiveLimit,
  ]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener('die-hub:demand-created', handler);
    return () => window.removeEventListener('die-hub:demand-created', handler);
  }, [loadData]);

  const visibleDemands = demands;

  const handleQuickStatusChange = async (demand: Demand, nextStatus: DemandStatus) => {
    if (nextStatus === 'RESOLVED') {
      setResolveTarget(demand);
      return;
    }
    await demandsApi.update(demand.id, { status: nextStatus });
    await loadData();
  };

  const handleConfirmResolve = async (resolution: string) => {
    if (!resolveTarget) return;
    setResolving(true);
    try {
      await demandsApi.update(resolveTarget.id, {
        status: 'RESOLVED',
        proposedResolution: resolution,
      });
      setResolveTarget(null);
      await loadData();
    } finally {
      setResolving(false);
    }
  };

  const handleReopen = async (demandId: string) => {
    const firstActive = activeStatusOptions[0]?.value || 'OPEN';
    await demandsApi.update(demandId, { status: firstActive });
    await loadData();
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-slate-900">Central de Demandas</h1>
          <p className="text-sm text-slate-500">
            Demandas finalizadas ficam arquivadas automaticamente para manter seu painel limpo.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div
            className={`flex rounded-lg border border-slate-200 bg-white p-1 ${
              tab === 'archived' ? 'pointer-events-none opacity-40' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setView('list');
                setPage(1);
              }}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                view === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <List className="h-4 w-4" />
              Lista
            </button>
            <button
              type="button"
              onClick={() => {
                setView('kanban');
                setPage(1);
              }}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                view === 'kanban'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Columns3 className="h-4 w-4" />
              Kanban
            </button>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            Nova Demanda
          </button>
        </div>
      </div>

      {/* Abas Em aberto / Arquivadas */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => {
            setTab('active');
            setPage(1);
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'active'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Em aberto
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              tab === 'active' ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'
            }`}
          >
            {tabCounts.active}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('archived');
            setStatusFilter('');
            setPage(1);
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'archived'
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Archive className="h-4 w-4" />
          Arquivadas / Resolvidas
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              tab === 'archived'
                ? 'bg-emerald-800 text-white'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {tabCounts.archived}
          </span>
        </button>
      </div>

      {/* Filtros (estrutura fixa e alinhada em ambas as abas) */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por assunto, escola, pessoa ou assunto do SAC..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        <select
          value={tab === 'archived' ? 'RESOLVED' : statusFilter}
          disabled={tab === 'archived'}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
        >
          {tab === 'archived' ? (
            <option value="RESOLVED">Status: Arquivadas</option>
          ) : (
            <>
              <option value="">Todos os status em aberto</option>
              {activeStatusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </>
          )}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value as DemandCategory | '');
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Todas as categorias</option>
          {categoryOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={schoolFilter}
          onChange={(e) => {
            setSchoolFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Todas as escolas</option>
          {schools.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-purple-800 sm:col-span-2 lg:col-span-5">
          <input
            type="checkbox"
            checked={onlyPendingSac}
            onChange={(e) => {
              setOnlyPendingSac(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded border-purple-300 text-purple-600"
          />
          Mostrar somente demandas com SAC pendente
        </label>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Carregando demandas...</p>
      ) : visibleDemands.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            {tab === 'archived'
              ? 'Nenhuma demanda arquivada encontrada.'
              : 'Nenhuma demanda em aberto encontrada para esses filtros.'}
          </p>
          {tab === 'active' && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              Registrar demanda
            </button>
          )}
        </div>
      ) : tab === 'archived' || view === 'list' ? (
        <div className={`space-y-3 transition-opacity ${fetching ? 'opacity-60' : ''}`}>
          {visibleDemands.map((d) => (
            <div
              key={d.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-300"
            >
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                <div className="min-w-0 flex-1 space-y-2">
                  <Link
                    href={`/demandas/${d.id}`}
                    className="block break-words text-base font-bold text-slate-900 hover:text-brand-700"
                  >
                    {d.title}
                  </Link>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <DemandPriorityBadge priority={d.priority} />
                    {!(d.hasSac && d.status === 'SAC_OPENED') && (
                      <DemandStatusBadge status={d.status} />
                    )}
                    <SacStatusBadge hasSac={d.hasSac} sacStatus={d.sacStatus} />
                  </div>

                  <p className="line-clamp-2 text-sm text-slate-600">{d.description}</p>

                  {d.status === 'RESOLVED' && d.proposedResolution && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950">
                      <span className="font-semibold">Resolução aplicada:</span>{' '}
                      {d.proposedResolution}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">
                      {d.school?.name || 'Geral / Sem escola'}
                    </span>
                    <span>•</span>
                    <span>
                      {d.requesterName} ({getLabel('REQUESTER_TYPE', d.requesterType)})
                    </span>
                    <span>•</span>
                    <span>{getLabel('DEMAND_CHANNEL', d.channel)}</span>
                    <span>•</span>
                    <span>Contato: {formatDate(d.contactedAt)}</span>
                    {d.resolvedAt && (
                      <>
                        <span>•</span>
                        <span>Finalizada: {formatDate(d.resolvedAt)}</span>
                      </>
                    )}
                    {d._count?.entries ? (
                      <>
                        <span>•</span>
                        <span>{d._count.entries} registro(s) no histórico</span>
                      </>
                    ) : null}
                  </div>
                </div>

                {/* Botão Abrir sempre antes de Finalizar / Reabrir */}
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {tab === 'active' && (
                    <select
                      value={d.status}
                      onChange={(e) => handleQuickStatusChange(d, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      {statusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  )}

                  <Link
                    href={`/demandas/${d.id}`}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Abrir
                  </Link>

                  {tab === 'active' ? (
                    <button
                      type="button"
                      onClick={() => setResolveTarget(d)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Finalizar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleReopen(d.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reabrir
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {activeStatusOptions.map((colOpt) => {
            const colDemands = visibleDemands.filter((d) => d.status === colOpt.value);
            return (
              <div
                key={colOpt.value}
                className="flex min-h-[340px] w-72 shrink-0 flex-col rounded-2xl border border-slate-200 bg-slate-100/80 p-3"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <DemandStatusBadge status={colOpt.value} />
                  <span className="text-xs font-bold text-slate-500">{colDemands.length}</span>
                </div>

                <div className="space-y-2.5">
                  {colDemands.map((d) => (
                    <div
                      key={d.id}
                      className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
                    >
                      <Link
                        href={`/demandas/${d.id}`}
                        className="block break-words text-sm font-bold leading-snug text-slate-900 [overflow-wrap:anywhere] hover:text-brand-700"
                      >
                        {d.title}
                      </Link>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {d.school?.name || 'Geral'}
                      </p>
                      <p className="truncate text-xs text-slate-500">{d.requesterName}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <DemandPriorityBadge priority={d.priority} />
                        <SacStatusBadge hasSac={d.hasSac} sacStatus={d.sacStatus} />
                      </div>
                      <select
                        value={d.status}
                        onChange={(e) => handleQuickStatusChange(d, e.target.value)}
                        className="mt-2.5 w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700"
                      >
                        {statusOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            Mover: {opt.label}
                          </option>
                        ))}
                      </select>
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        <Link
                          href={`/demandas/${d.id}`}
                          className="flex items-center justify-center rounded-md border border-slate-200 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Abrir
                        </Link>
                        <button
                          type="button"
                          onClick={() => setResolveTarget(d)}
                          className="flex items-center justify-center gap-1 rounded-md bg-emerald-50 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Finalizar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && (tab === 'archived' || view === 'list' || totalPages > 1) && (
        <Pagination
          page={tab === 'active' && view === 'kanban' ? 1 : page}
          totalPages={totalPages}
          total={total}
          limit={effectiveLimit}
          loading={fetching}
          itemLabel="demandas"
          onPageChange={setPage}
        />
      )}

      <QuickDemandModal open={modalOpen} onClose={() => setModalOpen(false)} onCreated={loadData} />

      <ResolveDemandModal
        open={Boolean(resolveTarget)}
        demandTitle={resolveTarget?.title || ''}
        initialResolution={resolveTarget?.proposedResolution}
        submitting={resolving}
        onClose={() => setResolveTarget(null)}
        onConfirm={handleConfirmResolve}
      />
    </div>
  );
}

export default function DemandasPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Carregando demandas...</p>}>
      <DemandasContent />
    </Suspense>
  );
}

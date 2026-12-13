'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  CheckSquare,
  Layers,
  LayoutGrid,
  List,
  Pencil,
  Phone,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Pagination } from '@/components/Pagination';
import { schoolsApi } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import {
  SCHOOL_SEGMENTS,
  SCHOOL_SEGMENT_COLORS,
  SCHOOL_SEGMENT_LABELS,
  formatBrPhone,
  formatInep,
  type School,
  type SchoolSegment,
} from '@/lib/types';
import { useDebouncedValue } from '@/lib/useDebouncedValue';

const SCHOOLS_PAGE_LIMIT = 12;

export default function EscolasPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [segmentFilter, setSegmentFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSchool, setEditingSchool] = useState<School | null>(null);

  // Create/Edit form
  const [name, setName] = useState('');
  const [inepCode, setInepCode] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [segments, setSegments] = useState<SchoolSegment[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Seleção em lote e modal de classificação em massa
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkApplyToUnassigned, setBulkApplyToUnassigned] = useState(false);
  const [bulkSegments, setBulkSegments] = useState<SchoolSegment[]>(['ANOS_INICIAIS']);
  const [bulkMode, setBulkMode] = useState<'ADD' | 'REPLACE'>('ADD');
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkError, setBulkError] = useState('');
  const [bulkSuccess, setBulkSuccess] = useState('');

  const { data, isPending, isFetching } = useQuery({
    queryKey: queryKeys.schools.list({
      search: debouncedSearch || undefined,
      segment: segmentFilter || undefined,
      page,
      limit: SCHOOLS_PAGE_LIMIT,
    }),
    queryFn: () =>
      schoolsApi.list({
        search: debouncedSearch || undefined,
        segment: segmentFilter || undefined,
        page,
        limit: SCHOOLS_PAGE_LIMIT,
      }),
    placeholderData: keepPreviousData,
  });

  const schools = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const unassignedCount = data?.unassignedCount ?? 0;
  const loading = isPending && !data;
  const fetching = isFetching && !isPending;

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const invalidateSchools = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.schools.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
    ]);

  const openCreateModal = () => {
    setEditingSchool(null);
    setName('');
    setInepCode('');
    setPhone('');
    setNotes('');
    setSegments(
      segmentFilter && segmentFilter !== 'NONE' ? [segmentFilter as SchoolSegment] : [],
    );
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEditModal = (school: School) => {
    setEditingSchool(school);
    setName(school.name);
    setInepCode(school.inepCode ? formatInep(school.inepCode) : '');
    setPhone(school.phone ? formatBrPhone(school.phone) : '');
    setNotes(school.notes || '');
    setSegments(school.segments ?? []);
    setErrorMsg('');
    setModalOpen(true);
  };

  const toggleFormSegment = (seg: SchoolSegment) => {
    setSegments((prev) =>
      prev.includes(seg) ? prev.filter((item) => item !== seg) : [...prev, seg],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const payload = {
        name: name.trim(),
        inepCode: inepCode ? formatInep(inepCode) : undefined,
        phone: phone ? formatBrPhone(phone) : undefined,
        notes: notes.trim() || undefined,
        segments,
      };

      if (editingSchool) {
        await schoolsApi.update(editingSchool.id, {
          name: payload.name,
          inepCode: payload.inepCode || null,
          phone: payload.phone || null,
          notes: payload.notes || null,
          segments: payload.segments,
        });
      } else {
        await schoolsApi.create(payload);
      }

      setModalOpen(false);
      await invalidateSchools();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível salvar a escola.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSelectSchool = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const allOnPageSelected =
    schools.length > 0 && schools.every((school) => selectedIds.includes(school.id));

  const toggleSelectPage = () => {
    if (allOnPageSelected) {
      const pageIds = new Set(schools.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...schools.map((s) => s.id)])));
    }
  };

  const openBulkModal = (applyUnassigned: boolean) => {
    setBulkApplyToUnassigned(applyUnassigned);
    setBulkSegments(['ANOS_INICIAIS']);
    setBulkMode('ADD');
    setBulkError('');
    setBulkModalOpen(true);
  };

  const toggleBulkSegment = (seg: SchoolSegment) => {
    setBulkSegments((prev) =>
      prev.includes(seg) ? prev.filter((item) => item !== seg) : [...prev, seg],
    );
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkError('');
    if (bulkSegments.length === 0) {
      setBulkError('Selecione pelo menos um segmento.');
      return;
    }

    setBulkSubmitting(true);
    try {
      const res = await schoolsApi.bulkAssignSegments({
        applyToUnassigned: bulkApplyToUnassigned,
        schoolIds: bulkApplyToUnassigned ? undefined : selectedIds,
        segments: bulkSegments,
        mode: bulkApplyToUnassigned ? 'REPLACE' : bulkMode,
      });
      setBulkModalOpen(false);
      if (!bulkApplyToUnassigned) {
        setSelectedIds([]);
      }
      setBulkSuccess(`${res.updatedCount} escola(s) atualizada(s) com sucesso.`);
      await invalidateSchools();
    } catch (err) {
      setBulkError(
        err instanceof Error ? err.message : 'Não foi possível classificar as escolas.',
      );
    } finally {
      setBulkSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Escolas & Contatos</h1>
          <p className="text-sm text-slate-500">
            Escolas por segmento, diretores, coordenadores e histórico de atendimentos.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setView('grid')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                view === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              Grade
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                view === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <List className="h-4 w-4" />
              Lista
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            Nova Escola
          </button>
        </div>
      </div>

      {/* Banner de classificação em lote para escolas sem segmento */}
      {!loading && unassignedCount > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-950">
                {unassignedCount} escola(s) ainda estão sem segmento definido
              </p>
              <p className="text-xs text-amber-800">
                Você pode marcar todas de uma vez (por exemplo, como Anos Iniciais) ou selecionar
                escolas específicas abaixo.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openBulkModal(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-700"
          >
            <Layers className="h-4 w-4" />
            Classificar todas de uma vez
          </button>
        </div>
      )}

      {bulkSuccess && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <span>{bulkSuccess}</span>
          <button
            type="button"
            onClick={() => setBulkSuccess('')}
            className="rounded p-1 text-emerald-700 hover:bg-emerald-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Busca e Filtro por Segmento */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome da escola ou código INEP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSegmentFilter('');
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                segmentFilter === ''
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Todos
            </button>
            {SCHOOL_SEGMENTS.map((seg) => (
              <button
                key={seg.value}
                type="button"
                onClick={() => {
                  setSegmentFilter(seg.value);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  segmentFilter === seg.value
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {seg.shortLabel}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setSegmentFilter('NONE');
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                segmentFilter === 'NONE'
                  ? 'bg-amber-700 text-white'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              Sem segmento
            </button>
          </div>

          {schools.length > 0 && (
            <button
              type="button"
              onClick={toggleSelectPage}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <CheckSquare className="h-3.5 w-3.5" />
              {allOnPageSelected ? 'Desmarcar página' : 'Selecionar página'}
            </button>
          )}
        </div>
      </div>

      {/* Barra de ação em lote para itens selecionados */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-950">
          <span className="font-semibold">
            {selectedIds.length} escola(s) selecionada(s)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-lg border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Limpar seleção
            </button>
            <button
              type="button"
              onClick={() => openBulkModal(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
            >
              <Layers className="h-3.5 w-3.5" />
              Definir segmento(s)
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Carregando escolas...</p>
      ) : schools.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-600">Nenhuma escola cadastrada ou encontrada.</p>
        </div>
      ) : view === 'grid' ? (
        <div
          className={`grid grid-cols-1 gap-4 transition-opacity md:grid-cols-2 lg:grid-cols-3 ${
            fetching ? 'opacity-60' : ''
          }`}
        >
          {schools.map((school) => {
            const isSelected = selectedIds.includes(school.id);
            const schoolSegs = school.segments ?? [];
            return (
              <div
                key={school.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition hover:border-brand-300 hover:shadow-md ${
                  isSelected ? 'border-brand-500 ring-1 ring-brand-300' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectSchool(school.id)}
                        aria-label={`Selecionar ${school.name}`}
                        className="h-4 w-4 rounded border-slate-300 text-brand-600"
                      />
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <Building2 className="h-5 w-5" />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {school.inepCode && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                          INEP {school.inepCode}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(school)}
                        title="Editar escola"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <Link
                    href={`/escolas/${school.id}`}
                    className="mt-3 block text-base font-bold text-slate-900 hover:text-brand-700"
                  >
                    {school.name}
                  </Link>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {schoolSegs.length === 0 ? (
                      <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        Sem segmento
                      </span>
                    ) : (
                      schoolSegs.map((seg) => (
                        <span
                          key={seg}
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            SCHOOL_SEGMENT_COLORS[seg] ||
                            'border-slate-200 bg-slate-100 text-slate-700'
                          }`}
                        >
                          {SCHOOL_SEGMENT_LABELS[seg] || seg}
                        </span>
                      ))
                    )}
                  </div>

                  <div className="mt-2 space-y-1 text-xs text-slate-500">
                    {school.phone && (
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {school.phone}
                      </p>
                    )}
                    {school.notes && <p className="line-clamp-2">{school.notes}</p>}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-medium text-slate-600">
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    {school._count?.contacts ?? 0} contatos
                  </span>
                  <div className="flex items-center gap-3">
                    <span>{school._count?.demands ?? 0} demandas</span>
                    <Link
                      href={`/escolas/${school.id}`}
                      className="font-semibold text-brand-600 hover:underline"
                    >
                      Abrir
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className={`divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-sm transition-opacity ${
            fetching ? 'opacity-60' : ''
          }`}
        >
          {schools.map((school) => {
            const isSelected = selectedIds.includes(school.id);
            const schoolSegs = school.segments ?? [];
            return (
              <div
                key={school.id}
                className={`flex flex-col justify-between gap-3 p-4 transition hover:bg-slate-50 sm:flex-row sm:items-center ${
                  isSelected ? 'bg-brand-50/40' : ''
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelectSchool(school.id)}
                    aria-label={`Selecionar ${school.name}`}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-600"
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/escolas/${school.id}`}
                        className="text-base font-bold text-slate-900 hover:text-brand-700"
                      >
                        {school.name}
                      </Link>
                      {school.inepCode && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                          INEP {school.inepCode}
                        </span>
                      )}
                      {schoolSegs.length === 0 ? (
                        <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          Sem segmento
                        </span>
                      ) : (
                        schoolSegs.map((seg) => (
                          <span
                            key={seg}
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              SCHOOL_SEGMENT_COLORS[seg] ||
                              'border-slate-200 bg-slate-100 text-slate-700'
                            }`}
                          >
                            {SCHOOL_SEGMENT_LABELS[seg] || seg}
                          </span>
                        ))
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      {school.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {school.phone}
                        </span>
                      )}
                      <span>{school._count?.contacts ?? 0} contato(s)</span>
                      <span>•</span>
                      <span>{school._count?.demands ?? 0} demanda(s)</span>
                      {school.notes && (
                        <>
                          <span>•</span>
                          <span className="truncate">{school.notes}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/escolas/${school.id}`}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Abrir
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEditModal(school)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && (
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          limit={SCHOOLS_PAGE_LIMIT}
          loading={fetching}
          itemLabel="escolas"
          onPageChange={setPage}
        />
      )}

      {/* Modal Criar / Editar Escola */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {editingSchool ? 'Editar Escola' : 'Cadastrar Escola'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <p className="text-xs text-slate-500">
                Campos marcados com <span className="font-bold text-rose-600">*</span> são
                obrigatórios.
              </p>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Nome da escola <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Escola Municipal João Paulo II"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Código INEP{' '}
                    <span className="font-normal normal-case text-slate-400">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    value={inepCode}
                    onChange={(e) => setInepCode(formatInep(e.target.value))}
                    placeholder="Somente números (8 dígitos)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Telefone{' '}
                    <span className="font-normal normal-case text-slate-400">(opcional)</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    maxLength={15}
                    value={phone}
                    onChange={(e) => setPhone(formatBrPhone(e.target.value))}
                    placeholder="(75) 3600-0000"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
                  Segmentos atendidos{' '}
                  <span className="font-normal normal-case text-slate-400">(opcional)</span>
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SCHOOL_SEGMENTS.map((seg) => {
                    const checked = segments.includes(seg.value);
                    return (
                      <label
                        key={seg.value}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                          checked
                            ? 'border-brand-400 bg-brand-50 text-brand-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFormSegment(seg.value)}
                          className="h-4 w-4 rounded border-slate-300 text-brand-600"
                        />
                        {seg.label}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Observações{' '}
                  <span className="font-normal normal-case text-slate-400">(opcional)</span>
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {submitting
                    ? 'Salvando...'
                    : editingSchool
                      ? 'Salvar Alterações'
                      : 'Cadastrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Classificação de Segmento em Lote */}
      {bulkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Classificar Escolas por Segmento</h2>
                <p className="text-xs text-slate-500">
                  {bulkApplyToUnassigned
                    ? `Aplicando às ${unassignedCount} escola(s) que ainda não possuem segmento.`
                    : `Aplicando às ${selectedIds.length} escola(s) selecionada(s).`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBulkModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {bulkError && (
              <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {bulkError}
              </div>
            )}

            <form onSubmit={handleBulkSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase text-slate-600">
                  Selecione o(s) segmento(s) <span className="text-rose-600">*</span>
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SCHOOL_SEGMENTS.map((seg) => {
                    const checked = bulkSegments.includes(seg.value);
                    return (
                      <label
                        key={seg.value}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition ${
                          checked
                            ? 'border-brand-400 bg-brand-50 text-brand-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleBulkSegment(seg.value)}
                          className="h-4 w-4 rounded border-slate-300 text-brand-600"
                        />
                        {seg.label}
                      </label>
                    );
                  })}
                </div>
              </div>

              {!bulkApplyToUnassigned && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
                    Como aplicar às escolas selecionadas
                  </label>
                  <select
                    value={bulkMode}
                    onChange={(e) => setBulkMode(e.target.value as 'ADD' | 'REPLACE')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="ADD">Adicionar aos segmentos já existentes</option>
                    <option value="REPLACE">Substituir os segmentos atuais</option>
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setBulkModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={bulkSubmitting}
                  className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {bulkSubmitting ? 'Aplicando...' : 'Aplicar Segmentos'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

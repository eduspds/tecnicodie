'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  LayoutGrid,
  List,
  Pencil,
  Phone,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { Pagination } from '@/components/Pagination';
import { schoolsApi } from '@/lib/api';
import { formatBrPhone, formatInep, type School } from '@/lib/types';
import { useDebouncedValue } from '@/lib/useDebouncedValue';

const SCHOOLS_PAGE_LIMIT = 12;

export default function EscolasPage() {
  const [schools, setSchools] = useState<School[]>([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSchool, setEditingSchool] = useState<School | null>(null);

  // Create/Edit form
  const [name, setName] = useState('');
  const [inepCode, setInepCode] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadSchools = useCallback(async () => {
    setFetching(true);
    try {
      const data = await schoolsApi.list({
        search: debouncedSearch || undefined,
        page,
        limit: SCHOOLS_PAGE_LIMIT,
      });
      setSchools(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } finally {
      setLoading(false);
      setFetching(false);
    }
  }, [debouncedSearch, page]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    loadSchools();
  }, [loadSchools]);

  const openCreateModal = () => {
    setEditingSchool(null);
    setName('');
    setInepCode('');
    setPhone('');
    setNotes('');
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEditModal = (school: School) => {
    setEditingSchool(school);
    setName(school.name);
    setInepCode(school.inepCode ? formatInep(school.inepCode) : '');
    setPhone(school.phone ? formatBrPhone(school.phone) : '');
    setNotes(school.notes || '');
    setErrorMsg('');
    setModalOpen(true);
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
      };

      if (editingSchool) {
        await schoolsApi.update(editingSchool.id, {
          name: payload.name,
          inepCode: payload.inepCode || null,
          phone: payload.phone || null,
          notes: payload.notes || null,
        });
      } else {
        await schoolsApi.create(payload);
      }

      setModalOpen(false);
      await loadSchools();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível salvar a escola.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Escolas & Contatos</h1>
          <p className="text-sm text-slate-500">
            Escolas dos Anos Iniciais sob seu atendimento, diretores, coordenadores e histórico.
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

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Buscar por nome da escola ou código INEP..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm focus:border-brand-500 focus:outline-none"
        />
      </div>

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
          {schools.map((school) => (
            <div
              key={school.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Building2 className="h-5 w-5" />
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
          ))}
        </div>
      ) : (
        <div
          className={`divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-sm transition-opacity ${
            fetching ? 'opacity-60' : ''
          }`}
        >
          {schools.map((school) => (
            <div
              key={school.id}
              className="flex flex-col justify-between gap-3 p-4 transition hover:bg-slate-50 sm:flex-row sm:items-center"
            >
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
          ))}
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
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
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
    </div>
  );
}

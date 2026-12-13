'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BookOpen, ExternalLink, Pin, Plus, Search, X } from 'lucide-react';
import { useOptions } from '@/components/OptionsContext';
import { Pagination } from '@/components/Pagination';
import { knowledgeApi } from '@/lib/api';
import {
  type KnowledgeArticle,
  type KnowledgeCategory,
} from '@/lib/types';
import { useDebouncedValue } from '@/lib/useDebouncedValue';

const KNOWLEDGE_PAGE_LIMIT = 10;

export default function ConhecimentoPage() {
  const { getGroup, getLabel } = useOptions();
  const knowledgeCategoryOptions = getGroup('KNOWLEDGE_CATEGORY');
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<KnowledgeCategory | ''>('');
  const [yearFilter, setYearFilter] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const debouncedYear = useDebouncedValue(yearFilter, 300);
  const effectiveYearQuery = yearFilter.trim() === '' ? '' : debouncedYear.trim();
  const [modalOpen, setModalOpen] = useState(false);
  const requestIdRef = useRef(0);

  // Create form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<KnowledgeCategory>('AGE_CUTOFF');
  const [referenceCode, setReferenceCode] = useState('');
  const [effectiveYear, setEffectiveYear] = useState('2026');
  const [tagsInput, setTagsInput] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadArticles = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setFetching(true);
    try {
      const data = await knowledgeApi.list({
        category: categoryFilter || undefined,
        effectiveYear: effectiveYearQuery || undefined,
        search: debouncedSearch || undefined,
        page,
        limit: KNOWLEDGE_PAGE_LIMIT,
      });
      if (reqId !== requestIdRef.current) return;
      setArticles(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
        setFetching(false);
      }
    }
  }, [categoryFilter, effectiveYearQuery, debouncedSearch, page]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, effectiveYearQuery]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      await knowledgeApi.create({
        title,
        category,
        referenceCode: referenceCode || null,
        effectiveYear: effectiveYear ? Number(effectiveYear) : null,
        content,
        tags,
        externalUrl: externalUrl || null,
        isPinned,
      });
      setTitle('');
      setReferenceCode('');
      setTagsInput('');
      setExternalUrl('');
      setContent('');
      setIsPinned(false);
      setModalOpen(false);
      await loadArticles();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Meu Guia DIE</h1>
          <p className="text-sm text-slate-500">
            Regras de data de corte (31/03), idades por série, portarias, calendário e carga horária.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Novo Conteúdo
        </button>
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por regra, G2, EJA, portaria, carga horária..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value as KnowledgeCategory | '');
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Todas as categorias</option>
          {knowledgeCategoryOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <div className="relative">
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            placeholder="Ano letivo (ex: 2026)"
            value={yearFilter}
            onChange={(e) => {
              setYearFilter(e.target.value.replace(/\D/g, '').slice(0, 4));
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 py-2 pl-3 pr-8 text-sm"
          />
          {yearFilter && (
            <button
              type="button"
              onClick={() => {
                setYearFilter('');
                setPage(1);
              }}
              aria-label="Limpar filtro de ano"
              className="absolute right-2 top-2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Carregando conteúdos...</p>
      ) : articles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-600">Nenhum conteúdo encontrado.</p>
        </div>
      ) : (
        <div className={`grid grid-cols-1 gap-4 transition-opacity md:grid-cols-2 ${fetching ? 'opacity-60' : ''}`}>
          {articles.map((art) => (
            <div
              key={art.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition hover:border-brand-300 ${
                art.isPinned ? 'border-brand-200 ring-1 ring-brand-100' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                    <BookOpen className="h-3 w-3" />
                    {getLabel('KNOWLEDGE_CATEGORY', art.category)}
                  </span>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    {art.effectiveYear && <span>Ano {art.effectiveYear}</span>}
                    {art.isPinned && (
                      <span className="inline-flex items-center gap-1 font-semibold text-brand-600">
                        <Pin className="h-3.5 w-3.5" />
                        Fixado
                      </span>
                    )}
                  </div>
                </div>

                <Link
                  href={`/conhecimento/${art.id}`}
                  className="mt-2.5 block text-lg font-bold text-slate-900 hover:text-brand-700"
                >
                  {art.title}
                </Link>

                {art.referenceCode && (
                  <p className="mt-0.5 text-xs font-medium text-slate-500">{art.referenceCode}</p>
                )}

                <p className="mt-2.5 line-clamp-4 whitespace-pre-wrap text-sm text-slate-600">
                  {art.content}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {art.tags.slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  {art.externalUrl && (
                    <a
                      href={art.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-700"
                    >
                      Link
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <Link
                    href={`/conhecimento/${art.id}`}
                    className="text-xs font-semibold text-brand-600 hover:underline"
                  >
                    Abrir / Editar
                  </Link>
                </div>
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
          limit={KNOWLEDGE_PAGE_LIMIT}
          loading={fetching}
          itemLabel="conteúdos"
          onPageChange={setPage}
        />
      )}

      {/* Modal Novo Conteúdo */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Novo Conteúdo no Meu Guia DIE</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <p className="text-xs text-slate-500">
                Campos marcados com <span className="font-bold text-rose-600">*</span> são
                obrigatórios.
              </p>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Título <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Carga horária mínima de Português e Matemática (1º ao 5º ano)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Categoria <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as KnowledgeCategory)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {knowledgeCategoryOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Ano letivo{' '}
                    <span className="font-normal normal-case text-slate-400">(opcional)</span>
                  </label>
                  <input
                    type="number"
                    value={effectiveYear}
                    onChange={(e) => setEffectiveYear(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Portaria / Lei de referência{' '}
                    <span className="font-normal normal-case text-slate-400">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    value={referenceCode}
                    onChange={(e) => setReferenceCode(e.target.value)}
                    placeholder="Ex: Portaria SEDUC nº 12/2026"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Tags (separadas por vírgula){' '}
                    <span className="font-normal normal-case text-slate-400">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="g2, eja, 31 de março, portaria"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Link externo (PDF / Diário Oficial / Drive){' '}
                  <span className="font-normal normal-case text-slate-400">(opcional)</span>
                </label>
                <input
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Conteúdo / Anotações <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={7}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Anote aqui a regra, tabela, passo a passo ou resumo da portaria..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600"
                />
                Fixar no topo (aparece na Consulta Rápida do Dashboard)
              </label>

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
                  {submitting ? 'Salvando...' : 'Salvar Conteúdo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Pin, Save, Trash2 } from 'lucide-react';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { useOptions } from '@/components/OptionsContext';
import { knowledgeApi } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import {
  type KnowledgeCategory,
} from '@/lib/types';

export default function KnowledgeDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const articleId = params.id;
  const { getGroup } = useOptions();
  const knowledgeCategoryOptions = getGroup('KNOWLEDGE_CATEGORY');

  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<KnowledgeCategory>('GENERAL_NOTE');
  const [referenceCode, setReferenceCode] = useState('');
  const [effectiveYear, setEffectiveYear] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);

  const syncedStampRef = useRef('');

  const { data: article, isPending: loading } = useQuery({
    queryKey: queryKeys.knowledge.detail(articleId),
    queryFn: () => knowledgeApi.get(articleId),
  });

  useEffect(() => {
    if (!article) return;
    const stamp = `${article.id}:${article.updatedAt}`;
    if (syncedStampRef.current === stamp) return;
    syncedStampRef.current = stamp;

    setTitle(article.title);
    setCategory(article.category);
    setReferenceCode(article.referenceCode || '');
    setEffectiveYear(article.effectiveYear ? String(article.effectiveYear) : '');
    setTagsInput(article.tags.join(', '));
    setExternalUrl(article.externalUrl || '');
    setContent(article.content);
    setIsPinned(article.isPinned);
  }, [article]);

  const invalidateKnowledge = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.knowledge.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
    ]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      await knowledgeApi.update(articleId, {
        title,
        category,
        referenceCode: referenceCode || null,
        effectiveYear: effectiveYear ? Number(effectiveYear) : null,
        content,
        tags,
        externalUrl: externalUrl || null,
        isPinned,
      });
      await invalidateKnowledge();
      setFeedback('Conteúdo atualizado com sucesso.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    setDeleteError('');
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await knowledgeApi.remove(articleId);
      await invalidateKnowledge();
      router.replace('/conhecimento');
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Não foi possível excluir o conteúdo.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <p className="text-sm text-slate-500">Carregando conteúdo...</p>;
  if (!article) return <p className="text-sm text-rose-600">Conteúdo não encontrado.</p>;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/conhecimento"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para Meu Guia DIE
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{article.title}</h1>
        </div>

        <div className="flex items-center gap-2">
          {article.externalUrl && (
            <a
              href={article.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Abrir documento externo
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Excluir
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
            Título
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Categoria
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
              Ano letivo
            </label>
            <input
              type="number"
              value={effectiveYear}
              onChange={(e) => setEffectiveYear(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Lei / Portaria de referência
            </label>
            <input
              type="text"
              value={referenceCode}
              onChange={(e) => setReferenceCode(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Tags (separadas por vírgula)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
            Link externo
          </label>
          <input
            type="url"
            value={externalUrl}
            onChange={(e) => setExternalUrl(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
            Conteúdo
          </label>
          <textarea
            rows={12}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-600"
            />
            <Pin className="h-4 w-4 text-brand-600" />
            Fixar na Consulta Rápida do Dashboard
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </form>

      <ConfirmDeleteModal
        open={deleteOpen}
        title="Excluir conteúdo do Meu Guia DIE?"
        description={`O conteúdo "${article.title}" será removido permanentemente da base de conhecimento.`}
        loading={deleting}
        error={deleteError}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

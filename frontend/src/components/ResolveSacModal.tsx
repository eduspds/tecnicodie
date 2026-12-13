'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { getLocalTodayDateString } from '@/lib/types';

interface ResolveSacModalProps {
  open: boolean;
  sacTitle: string;
  initialResolvedAt?: string | null;
  initialResponse?: string | null;
  submitting?: boolean;
  onClose: () => void;
  onConfirm: (data: {
    sacResolvedAt: string;
    sacResolutionResponse: string;
  }) => Promise<void> | void;
}

export function ResolveSacModal({
  open,
  sacTitle,
  initialResolvedAt,
  initialResponse,
  submitting = false,
  onClose,
  onConfirm,
}: ResolveSacModalProps) {
  const [sacResolvedAt, setSacResolvedAt] = useState(getLocalTodayDateString());
  const [sacResolutionResponse, setSacResolutionResponse] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setSacResolvedAt(initialResolvedAt ? initialResolvedAt.slice(0, 10) : getLocalTodayDateString());
    setSacResolutionResponse(initialResponse || '');
    setError('');
  }, [open, initialResolvedAt, initialResponse]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sacResolvedAt) {
      setError('Informe a data de finalização do SAC.');
      return;
    }
    const cleanedResponse = sacResolutionResponse.trim();
    if (!cleanedResponse) {
      setError('Informe qual foi a resposta proposta pela equipe de suporte.');
      return;
    }
    setError('');
    await onConfirm({
      sacResolvedAt: new Date(`${sacResolvedAt}T12:00:00`).toISOString(),
      sacResolutionResponse: cleanedResponse,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Finalizar SAC</h2>
              <p className="line-clamp-1 text-xs text-slate-500">{sacTitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-xs text-slate-500">
          Campos marcados com <span className="font-bold text-rose-600">*</span> são obrigatórios.
        </p>

        {error && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Data de finalização do SAC <span className="text-rose-600">*</span>
            </label>
            <input
              type="date"
              required
              value={sacResolvedAt}
              onChange={(e) => setSacResolvedAt(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Resposta / solução proposta pela equipe de suporte{' '}
              <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={4}
              required
              autoFocus
              placeholder="Descreva o retorno ou correção informada pelo suporte..."
              value={sacResolutionResponse}
              onChange={(e) => setSacResolutionResponse(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Finalizando...' : 'Finalizar SAC'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

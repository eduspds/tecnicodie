'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Lock, Mail, MessageSquare, RotateCcw, Save, Send, Trash2 } from 'lucide-react';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { useOptions } from '@/components/OptionsContext';
import { ResolveDemandModal } from '@/components/ResolveDemandModal';
import {
  DemandPriorityBadge,
  DemandStatusBadge,
  SacStatusBadge,
} from '@/components/StatusBadge';
import { demandsApi, schoolsApi } from '@/lib/api';
import {
  DEMAND_PRIORITY_LABELS,
  ENTRY_TYPE_LABELS,
  SAC_STATUS_LABELS,
  formatDateTime,
  getLocalTodayDateString,
  toDateInputValue,
  type Demand,
  type DemandCategory,
  type DemandChannel,
  type DemandEntryType,
  type DemandPriority,
  type DemandStatus,
  type RequesterType,
  type SacStatus,
  type SchoolOption,
} from '@/lib/types';

export default function DemandDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const demandId = params.id;
  const { getGroup } = useOptions();
  const statusOptions = getGroup('DEMAND_STATUS');
  const categoryOptions = getGroup('DEMAND_CATEGORY');
  const channelOptions = getGroup('DEMAND_CHANNEL');
  const requesterTypeOptions = getGroup('REQUESTER_TYPE');

  const [demand, setDemand] = useState<Demand | null>(null);
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Editable fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [proposedResolution, setProposedResolution] = useState('');
  const [requesterName, setRequesterName] = useState('');
  const [requesterType, setRequesterType] = useState<RequesterType>('TEACHER');
  const [schoolId, setSchoolId] = useState('');
  const [category, setCategory] = useState<DemandCategory>('OTHER');
  const [status, setStatus] = useState<DemandStatus>('OPEN');
  const [priority, setPriority] = useState<DemandPriority>('MEDIUM');
  const [channel, setChannel] = useState<DemandChannel>('WHATSAPP');
  const [contactedAt, setContactedAt] = useState('');

  // SAC fields
  const [hasSac, setHasSac] = useState(false);
  const [sacStatus, setSacStatus] = useState<SacStatus>('NONE');
  const [sacEmailSubject, setSacEmailSubject] = useState('');
  const [sacEmailSentAt, setSacEmailSentAt] = useState('');
  const [sacNotes, setSacNotes] = useState('');
  const [sacResolvedAt, setSacResolvedAt] = useState('');
  const [sacResolutionResponse, setSacResolutionResponse] = useState('');

  // Timeline entry
  const [entryType, setEntryType] = useState<DemandEntryType>('WHATSAPP_LOG');
  const [entryContent, setEntryContent] = useState('');
  const [addingEntry, setAddingEntry] = useState(false);

  const loadDemand = useCallback(async () => {
    try {
      const [data, schoolsList] = await Promise.all([demandsApi.get(demandId), schoolsApi.options()]);
      setDemand(data);
      setSchools(schoolsList);

      setTitle(data.title);
      setDescription(data.description);
      setProposedResolution(data.proposedResolution || '');
      setRequesterName(data.requesterName);
      setRequesterType(data.requesterType);
      setSchoolId(data.schoolId || '');
      setCategory(data.category);
      setStatus(data.status);
      setPriority(data.priority);
      setChannel(data.channel);
      setContactedAt(toDateInputValue(data.contactedAt) || getLocalTodayDateString());
      setHasSac(data.hasSac);
      setSacStatus(data.sacStatus === 'IN_ANALYSIS' ? 'PENDING' : data.sacStatus);
      setSacEmailSubject(data.sacEmailSubject || '');
      setSacEmailSentAt(toDateInputValue(data.sacEmailSentAt) || getLocalTodayDateString());
      setSacNotes(data.sacNotes || '');
      setSacResolvedAt(toDateInputValue(data.sacResolvedAt) || getLocalTodayDateString());
      setSacResolutionResponse(data.sacResolutionResponse || '');
    } finally {
      setLoading(false);
    }
  }, [demandId]);

  useEffect(() => {
    loadDemand();
  }, [loadDemand]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setMessage('');

    if (!contactedAt) {
      setErrorMsg('Informe o dia do contato.');
      return;
    }

    if (hasSac && !sacEmailSentAt) {
      setErrorMsg('Informe a data de envio do SAC.');
      return;
    }

    if (hasSac && sacStatus === 'RESOLVED') {
      if (!sacResolvedAt) {
        setErrorMsg('Informe a data de finalização do SAC.');
        return;
      }
      if (!sacResolutionResponse.trim()) {
        setErrorMsg('Informe a resposta proposta pela equipe de suporte para finalizar o SAC.');
        return;
      }
    }

    if (status === 'RESOLVED' && !proposedResolution.trim()) {
      setErrorMsg('Informe como a demanda foi resolvida antes de marcá-la como Resolvida.');
      return;
    }

    setSaving(true);
    try {
      await demandsApi.update(demandId, {
        title,
        description,
        proposedResolution: proposedResolution.trim() || undefined,
        requesterName,
        requesterType,
        schoolId: schoolId || null,
        category,
        status,
        priority,
        channel,
        contactedAt: new Date(`${contactedAt}T12:00:00`).toISOString(),
        hasSac,
        sacStatus: hasSac ? (sacStatus === 'NONE' ? 'PENDING' : sacStatus) : 'NONE',
        sacEmailSubject: hasSac ? sacEmailSubject || null : null,
        sacEmailSentAt:
          hasSac && sacEmailSentAt ? new Date(`${sacEmailSentAt}T12:00:00`).toISOString() : null,
        sacNotes: hasSac ? sacNotes || null : null,
        sacResolvedAt:
          hasSac && sacStatus === 'RESOLVED' && sacResolvedAt
            ? new Date(`${sacResolvedAt}T12:00:00`).toISOString()
            : null,
        sacResolutionResponse:
          hasSac && sacStatus === 'RESOLVED' ? sacResolutionResponse.trim() : null,
      });
      await loadDemand();
      setMessage(
        status === 'RESOLVED'
          ? 'Demanda finalizada e arquivada com sucesso.'
          : 'Alterações salvas com sucesso.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmResolve = async (resolution: string) => {
    setResolving(true);
    setErrorMsg('');
    try {
      await demandsApi.update(demandId, {
        status: 'RESOLVED',
        proposedResolution: resolution,
      });
      setResolveModalOpen(false);
      await loadDemand();
      setMessage('Demanda finalizada e arquivada com sucesso.');
    } finally {
      setResolving(false);
    }
  };

  const handleReopen = async () => {
    setSaving(true);
    setErrorMsg('');
    setMessage('');
    try {
      const firstActive =
        statusOptions.find((opt) => opt.value !== 'RESOLVED')?.value || 'OPEN';
      await demandsApi.update(demandId, { status: firstActive });
      await loadDemand();
      setMessage('Demanda reaberta com sucesso. Edição liberada.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryContent.trim()) return;
    setAddingEntry(true);
    try {
      await demandsApi.addEntry(demandId, {
        type: entryType,
        content: entryContent,
      });
      setEntryContent('');
      await loadDemand();
    } finally {
      setAddingEntry(false);
    }
  };

  const handleDelete = () => {
    setDeleteError('');
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await demandsApi.remove(demandId);
      router.replace('/demandas');
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Não foi possível excluir a demanda.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-slate-500">Carregando demanda...</p>;
  }

  if (!demand) {
    return <p className="text-sm text-rose-600">Demanda não encontrada.</p>;
  }

  const isResolved = demand.status === 'RESOLVED';

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/demandas"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para Demandas
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">{demand.title}</h1>
            <DemandPriorityBadge priority={demand.priority} />
            {!(demand.hasSac && demand.status === 'SAC_OPENED') && (
              <DemandStatusBadge status={demand.status} />
            )}
            <SacStatusBadge hasSac={demand.hasSac} sacStatus={demand.sacStatus} />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isResolved ? (
            <button
              type="button"
              onClick={() => setResolveModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Finalizar e Arquivar
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleReopen}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {saving ? 'Reabrindo...' : 'Reabrir demanda'}
            </button>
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

      {isResolved && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Esta demanda está <strong>finalizada e arquivada (somente leitura)</strong>. Para
              alterar algum campo ou adicionar registros no histórico, clique em{' '}
              <strong>Reabrir demanda</strong>.
            </span>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Formulário Principal */}
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
        >
          <fieldset disabled={isResolved} className="space-y-5 disabled:opacity-80">
            <p className="text-xs text-slate-500">
              Campos marcados com <span className="font-bold text-rose-600">*</span> são
              obrigatórios.
            </p>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Assunto / Título <span className="text-rose-600">*</span>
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
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DemandStatus)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Prioridade
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as DemandPriority)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {Object.entries(DEMAND_PRIORITY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DemandCategory)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Escola <span className="font-normal normal-case text-slate-400">(opcional)</span>
              </label>
              <select
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Geral / Sem escola</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Solicitante <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Perfil
              </label>
              <select
                value={requesterType}
                onChange={(e) => setRequesterType(e.target.value as RequesterType)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {requesterTypeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Canal
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as DemandChannel)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {channelOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Dia do contato <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                required
                value={contactedAt}
                onChange={(e) => setContactedAt(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Descrição do problema <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Resolução aplicada{' '}
              {status === 'RESOLVED' ? (
                <span className="text-rose-600">*</span>
              ) : (
                <span className="font-normal normal-case text-slate-400">
                  (obrigatória ao finalizar)
                </span>
              )}
            </label>
            <textarea
              rows={3}
              required={status === 'RESOLVED'}
              value={proposedResolution}
              onChange={(e) => setProposedResolution(e.target.value)}
              placeholder="Descreva como esta demanda foi resolvida..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {/* Controle de SAC */}
          <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-purple-900">
              <input
                type="checkbox"
                checked={hasSac}
                onChange={(e) => setHasSac(e.target.checked)}
                className="h-4 w-4 rounded border-purple-300 text-purple-600"
              />
              <Mail className="h-4 w-4 text-purple-700" />
              Controle de SAC (E-mail enviado para o suporte)
            </label>

            {hasSac && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-purple-900">
                    Status do SAC
                  </label>
                  <select
                    value={sacStatus === 'NONE' ? 'PENDING' : sacStatus}
                    onChange={(e) => setSacStatus(e.target.value as SacStatus)}
                    className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="PENDING">{SAC_STATUS_LABELS.PENDING}</option>
                    <option value="RESOLVED">{SAC_STATUS_LABELS.RESOLVED}</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-purple-900">
                    Data de envio <span className="font-bold text-rose-600">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={sacEmailSentAt}
                    onChange={(e) => setSacEmailSentAt(e.target.value)}
                    className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-purple-900">
                    Assunto do e-mail enviado{' '}
                    <span className="font-normal text-purple-600">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    value={sacEmailSubject}
                    onChange={(e) => setSacEmailSubject(e.target.value)}
                    className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm"
                  />
                </div>

                {sacStatus === 'RESOLVED' && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-purple-900">
                        Data de finalização do SAC{' '}
                        <span className="font-bold text-rose-600">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={sacResolvedAt}
                        onChange={(e) => setSacResolvedAt(e.target.value)}
                        className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-purple-900">
                        Resposta proposta pela equipe de suporte{' '}
                        <span className="font-bold text-rose-600">*</span>
                      </label>
                      <textarea
                        rows={2}
                        required
                        placeholder="Qual foi a solução ou retorno informado pelo suporte?"
                        value={sacResolutionResponse}
                        onChange={(e) => setSacResolutionResponse(e.target.value)}
                        className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </>
                )}

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-purple-900">
                    Observações e retorno do suporte
                  </label>
                  <textarea
                    rows={2}
                    value={sacNotes}
                    onChange={(e) => setSacNotes(e.target.value)}
                    className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}
          </div>
          </fieldset>

          {!isResolved && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          )}
        </form>

        {/* Timeline de Registros */}
        <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">Histórico & Mensagens</h2>
          </div>
          <p className="text-xs text-slate-500">
            Todas as alterações da demanda, mensagens do WhatsApp, pareceres e atualizações do SAC
            ficam registradas abaixo.
          </p>

          {isResolved ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              Demanda finalizada — reabra a demanda para adicionar novos registros ao histórico.
            </div>
          ) : (
            <form onSubmit={handleAddEntry} className="space-y-3 rounded-xl bg-slate-50 p-3">
              <select
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as DemandEntryType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              >
                <option value="WHATSAPP_LOG">Mensagem do WhatsApp</option>
                <option value="BOSS_VALIDATION">Validação da Chefia</option>
                <option value="SAC_UPDATE">Atualização de SAC</option>
                <option value="NOTE">Anotação interna</option>
              </select>

              <textarea
                rows={3}
                required
                placeholder="Cole a mensagem ou escreva uma atualização..."
                value={entryContent}
                onChange={(e) => setEntryContent(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />

              <button
                type="submit"
                disabled={addingEntry}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {addingEntry ? 'Adicionando...' : 'Registrar no Histórico'}
              </button>
            </form>
          )}

          <div className="space-y-3">
            {(demand.entries || []).length === 0 ? (
              <p className="text-xs text-slate-500">Nenhum registro na timeline ainda.</p>
            ) : (
              (demand.entries || []).map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-xl border p-3 text-sm ${
                    entry.type === 'WHATSAPP_LOG'
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : entry.type === 'BOSS_VALIDATION'
                        ? 'border-amber-200 bg-amber-50/60'
                        : entry.type === 'SAC_UPDATE'
                          ? 'border-purple-200 bg-purple-50/60'
                          : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
                    <span>{ENTRY_TYPE_LABELS[entry.type]}</span>
                    <span>{formatDateTime(entry.occurredAt)}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-slate-800">{entry.content}</p>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>

      <ResolveDemandModal
        open={resolveModalOpen}
        demandTitle={demand.title}
        initialResolution={proposedResolution}
        submitting={resolving}
        onClose={() => setResolveModalOpen(false)}
        onConfirm={handleConfirmResolve}
      />

      <ConfirmDeleteModal
        open={deleteModalOpen}
        title="Excluir esta demanda?"
        description={`A demanda "${demand.title}" e todo o seu histórico serão removidos permanentemente.`}
        loading={deleting}
        error={deleteError}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

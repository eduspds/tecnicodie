'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Mail, MessageSquare, Search, X } from 'lucide-react';
import { useOptions } from '@/components/OptionsContext';
import { contactsApi, demandsApi, schoolsApi } from '@/lib/api';
import {
  DEMAND_PRIORITY_LABELS,
  SAC_STATUS_LABELS,
  getLocalTodayDateString,
  type Contact,
  type DemandCategory,
  type DemandChannel,
  type DemandPriority,
  type DemandStatus,
  type RequesterType,
  type SacStatus,
  type School,
} from '@/lib/types';

interface QuickDemandModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
  defaultSchoolId?: string;
  defaultHasSac?: boolean;
}

export function QuickDemandModal({
  open,
  onClose,
  onCreated,
  defaultSchoolId,
  defaultHasSac = false,
}: QuickDemandModalProps) {
  const { getGroup, getLabel } = useOptions();
  const activeStatusOptions = getGroup('DEMAND_STATUS').filter((o) => o.value !== 'RESOLVED');
  const categoryOptions = getGroup('DEMAND_CATEGORY');
  const channelOptions = getGroup('DEMAND_CHANNEL');
  const requesterTypeOptions = getGroup('REQUESTER_TYPE');
  const [schools, setSchools] = useState<School[]>([]);
  const [schoolSearch, setSchoolSearch] = useState('');
  const [schoolDropdownOpen, setSchoolDropdownOpen] = useState(false);
  const schoolBoxRef = useRef<HTMLDivElement>(null);

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [schoolId, setSchoolId] = useState(defaultSchoolId || '');
  const [contactId, setContactId] = useState('');
  const [requesterName, setRequesterName] = useState('');
  const [requesterType, setRequesterType] = useState<RequesterType>('TEACHER');
  const [channel, setChannel] = useState<DemandChannel>('WHATSAPP');
  const [contactedAt, setContactedAt] = useState(getLocalTodayDateString);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DemandCategory>('SYSTEM_ERROR');
  const [priority, setPriority] = useState<DemandPriority>('MEDIUM');
  const [status, setStatus] = useState<DemandStatus>('OPEN');
  const [description, setDescription] = useState('');
  const [initialWhatsappLog, setInitialWhatsappLog] = useState('');

  const [hasSac, setHasSac] = useState(defaultHasSac);
  const [sacStatus, setSacStatus] = useState<SacStatus>('PENDING');
  const [sacEmailSubject, setSacEmailSubject] = useState('');
  const [sacEmailSentAt, setSacEmailSentAt] = useState(getLocalTodayDateString);
  const [sacNotes, setSacNotes] = useState('');
  const [sacResolvedAt, setSacResolvedAt] = useState(getLocalTodayDateString);
  const [sacResolutionResponse, setSacResolutionResponse] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    const today = getLocalTodayDateString();
    setContactedAt((prev) => prev || today);
    setSacEmailSentAt((prev) => prev || today);
    setSacResolvedAt((prev) => prev || today);

    if (defaultSchoolId) setSchoolId(defaultSchoolId);
    setHasSac(defaultHasSac);
    if (defaultHasSac) {
      setCategory('SYSTEM_ERROR');
      setStatus('SAC_OPENED');
    } else {
      setStatus('OPEN');
    }

    schoolsApi
      .list()
      .then((list) => {
        setSchools(list);
        if (defaultSchoolId) {
          const found = list.find((s) => s.id === defaultSchoolId);
          setSchoolSearch(found ? found.name : '');
        }
      })
      .catch(() => {});
  }, [open, defaultSchoolId, defaultHasSac]);

  useEffect(() => {
    if (!open) return;
    if (!schoolId) {
      setContacts([]);
      setContactId('');
      return;
    }

    let cancelled = false;
    setLoadingContacts(true);
    contactsApi
      .list({ schoolId })
      .then((list) => {
        if (!cancelled) setContacts(list);
      })
      .catch(() => {
        if (!cancelled) setContacts([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingContacts(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, schoolId]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (schoolBoxRef.current && !schoolBoxRef.current.contains(event.target as Node)) {
        setSchoolDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const selectedSchool = useMemo(
    () => schools.find((s) => s.id === schoolId) || null,
    [schools, schoolId],
  );

  const filteredSchools = useMemo(() => {
    const term = schoolSearch.trim().toLowerCase();
    if (!term || (selectedSchool && term === selectedSchool.name.toLowerCase())) {
      return schools;
    }
    return schools.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        (s.neighborhood && s.neighborhood.toLowerCase().includes(term)) ||
        (s.inepCode && s.inepCode.toLowerCase().includes(term)),
    );
  }, [schools, schoolSearch, selectedSchool]);

  if (!open) return null;

  const handleSelectSchool = (school: School | null) => {
    if (!school) {
      setSchoolId('');
      setSchoolSearch('');
    } else {
      setSchoolId(school.id);
      setSchoolSearch(school.name);
    }
    setContactId('');
    setSchoolDropdownOpen(false);
  };

  const handleSelectContact = (selectedId: string) => {
    setContactId(selectedId);
    const found = contacts.find((c) => c.id === selectedId);
    if (found) {
      setRequesterName(found.name);
      setRequesterType(found.role as RequesterType);
    }
  };

  const resetForm = () => {
    const today = getLocalTodayDateString();
    setSchoolId(defaultSchoolId || '');
    const defaultSchool = defaultSchoolId
      ? schools.find((s) => s.id === defaultSchoolId) || null
      : null;
    setSchoolSearch(defaultSchool ? defaultSchool.name : '');
    setSchoolDropdownOpen(false);
    setContactId('');
    setContacts([]);
    setRequesterName('');
    setRequesterType('TEACHER');
    setChannel('WHATSAPP');
    setContactedAt(today);
    setTitle('');
    setCategory('SYSTEM_ERROR');
    setPriority('MEDIUM');
    setStatus(defaultHasSac ? 'SAC_OPENED' : 'OPEN');
    setDescription('');
    setInitialWhatsappLog('');
    setHasSac(defaultHasSac);
    setSacStatus('PENDING');
    setSacEmailSubject('');
    setSacEmailSentAt(today);
    setSacNotes('');
    setSacResolvedAt(today);
    setSacResolutionResponse('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!contactedAt) {
      setError('Informe o dia do contato.');
      return;
    }

    if (hasSac && !sacEmailSentAt) {
      setError('Informe a data do envio do SAC.');
      return;
    }

    if (hasSac && sacStatus === 'RESOLVED') {
      if (!sacResolvedAt) {
        setError('Informe a data de finalização do SAC.');
        return;
      }
      if (!sacResolutionResponse.trim()) {
        setError('Informe a resposta proposta pela equipe de suporte para finalizar o SAC.');
        return;
      }
    }

    setSubmitting(true);
    try {
      await demandsApi.create({
        title,
        description,
        requesterName,
        requesterType,
        category,
        status,
        priority,
        channel,
        contactedAt: new Date(`${contactedAt}T12:00:00`).toISOString(),
        hasSac,
        sacStatus: hasSac ? sacStatus : 'NONE',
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
        schoolId: schoolId || null,
        contactId: contactId || null,
        initialWhatsappLog: initialWhatsappLog || undefined,
      });

      resetForm();
      window.dispatchEvent(new CustomEvent('die-hub:demand-created'));
      onCreated?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a demanda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {defaultHasSac ? 'Registrar Novo SAC' : 'Registro Rápido de Demanda'}
            </h2>
            <p className="text-xs text-slate-500">
              {defaultHasSac
                ? 'Registre um bug ou chamado que precisou ser encaminhado por e-mail ao suporte.'
                : 'Salve atendimentos do WhatsApp ou presenciais. A resolução será informada ao finalizar.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <p className="text-xs text-slate-500">
            Campos marcados com <span className="font-bold text-rose-600">*</span> são
            obrigatórios.
          </p>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Escola (combobox alinhado) e Funcionário vinculado */}
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            <div ref={schoolBoxRef} className="relative">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Escola <span className="font-normal normal-case text-slate-400">(opcional)</span>
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={schoolSearch}
                  onFocus={() => setSchoolDropdownOpen(true)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSchoolSearch(val);
                    setSchoolDropdownOpen(true);
                    if (!val.trim()) {
                      setSchoolId('');
                      setContactId('');
                    }
                  }}
                  placeholder="Sem escola vinculada (digite para buscar)..."
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-14 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                />
                {schoolId && (
                  <button
                    type="button"
                    onClick={() => handleSelectSchool(null)}
                    title="Limpar escola selecionada"
                    className="absolute right-8 top-2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSchoolDropdownOpen((prev) => !prev)}
                  className="absolute right-2 top-2 rounded p-1 text-slate-400 hover:text-slate-700"
                  aria-label="Abrir lista de escolas"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>

              {schoolDropdownOpen && (
                <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                  <button
                    type="button"
                    onClick={() => handleSelectSchool(null)}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50 ${
                      !schoolId ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-700'
                    }`}
                  >
                    <span>Sem escola vinculada / Geral</span>
                  </button>
                  {filteredSchools.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-slate-500">
                      Nenhuma escola encontrada com esse filtro.
                    </p>
                  ) : (
                    filteredSchools.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSchool(s)}
                        className={`flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-slate-50 ${
                          s.id === schoolId
                            ? 'bg-brand-50 font-semibold text-brand-700'
                            : 'text-slate-800'
                        }`}
                      >
                        <span className="truncate">{s.name}</span>
                        {s.inepCode && (
                          <span className="text-[11px] text-slate-400">INEP {s.inepCode}</span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Funcionário da escola{' '}
                <span className="font-normal normal-case text-slate-400">(opcional)</span>
              </label>
              <select
                value={contactId}
                disabled={!schoolId || loadingContacts}
                onChange={(e) => handleSelectContact(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
              >
                {!schoolId ? (
                  <option value="">Selecione uma escola para listar funcionários</option>
                ) : loadingContacts ? (
                  <option value="">Carregando funcionários...</option>
                ) : contacts.length === 0 ? (
                  <option value="">Nenhum funcionário nesta escola — digite abaixo</option>
                ) : (
                  <>
                    <option value="">Selecionar funcionário ou digitar abaixo...</option>
                    {contacts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({getLabel('CONTACT_ROLE', c.role)})
                      </option>
                    ))}
                  </>
                )}
              </select>
              {schoolId && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Exibindo somente funcionários vinculados à escola selecionada.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Nome de quem entrou em contato <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Prof. Maria ou Mãe do aluno João"
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Perfil do solicitante{' '}
                <span className="font-normal normal-case text-slate-400">(opcional)</span>
              </label>
              <select
                value={requesterType}
                onChange={(e) => setRequesterType(e.target.value as RequesterType)}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none"
              >
                {requesterTypeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Canal e Dia do contato (obrigatório com data atual por padrão) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Canal de atendimento{' '}
                <span className="font-normal normal-case text-slate-400">(opcional)</span>
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as DemandChannel)}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none"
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
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Título e Classificação */}
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Assunto / Título curto <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Erro ao fechar notas do 4º bimestre na turma 3º ano B"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Categoria{' '}
                <span className="font-normal normal-case text-slate-400">(opcional)</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DemandCategory)}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none"
              >
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Prioridade{' '}
                <span className="font-normal normal-case text-slate-400">(opcional)</span>
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as DemandPriority)}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none"
              >
                {Object.entries(DEMAND_PRIORITY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Status inicial{' '}
                <span className="font-normal normal-case text-slate-400">(opcional)</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DemandStatus)}
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none"
              >
                {activeStatusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Descrição do problema */}
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Descrição do problema <span className="text-rose-600">*</span>
            </label>
            <textarea
              required
              rows={3}
              placeholder="Descreva o que foi relatado... (Quando finalizar a demanda, o sistema pedirá como ela foi resolvida.)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>

          {/* Mensagem do WhatsApp */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-800">
              <MessageSquare className="h-4 w-4" />
              Colar mensagem do WhatsApp{' '}
              <span className="font-normal normal-case text-emerald-700">(opcional)</span>
            </label>
            <textarea
              rows={2}
              placeholder="Cole aqui a mensagem original enviada no WhatsApp para não perder caso seja temporária..."
              value={initialWhatsappLog}
              onChange={(e) => setInitialWhatsappLog(e.target.value)}
              className="w-full rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Controle de SAC */}
          <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-4">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-purple-900">
              <input
                type="checkbox"
                checked={hasSac}
                onChange={(e) => setHasSac(e.target.checked)}
                className="h-4 w-4 rounded border-purple-300 text-purple-600"
              />
              <Mail className="h-4 w-4 text-purple-700" />
              Foi aberto SAC (e-mail para o suporte do sistema)?{' '}
              <span className="text-xs font-normal text-purple-700">(opcional)</span>
            </label>

            {hasSac && (
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-purple-900">
                    Status do SAC <span className="font-normal text-purple-600">(opcional)</span>
                  </label>
                  <select
                    value={sacStatus}
                    onChange={(e) => setSacStatus(e.target.value as SacStatus)}
                    className="h-10 w-full rounded-lg border border-purple-200 bg-white px-3 text-sm"
                  >
                    <option value="PENDING">{SAC_STATUS_LABELS.PENDING}</option>
                    <option value="RESOLVED">{SAC_STATUS_LABELS.RESOLVED}</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-purple-900">
                    Data do envio <span className="font-bold text-rose-600">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={sacEmailSentAt}
                    onChange={(e) => setSacEmailSentAt(e.target.value)}
                    className="h-10 w-full rounded-lg border border-purple-200 bg-white px-3 text-sm"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-purple-900">
                    Assunto do e-mail enviado{' '}
                    <span className="font-normal text-purple-600">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: [SEDUC-DIE] Erro 500 ao fechar diário"
                    value={sacEmailSubject}
                    onChange={(e) => setSacEmailSubject(e.target.value)}
                    className="h-10 w-full rounded-lg border border-purple-200 bg-white px-3 text-sm"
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
                        className="h-10 w-full rounded-lg border border-purple-200 bg-white px-3 text-sm"
                      />
                    </div>

                    <div className="md:col-span-2">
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

                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-purple-900">
                    Observações do SAC{' '}
                    <span className="font-normal text-purple-600">(opcional)</span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Detalhes enviados no e-mail..."
                    value={sacNotes}
                    onChange={(e) => setSacNotes(e.target.value)}
                    className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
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
              className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
            >
              {submitting ? 'Salvando...' : defaultHasSac ? 'Salvar SAC' : 'Salvar Demanda'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

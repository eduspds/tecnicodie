'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { useOptions } from '@/components/OptionsContext';
import { QuickDemandModal } from '@/components/QuickDemandModal';
import { DemandStatusBadge } from '@/components/StatusBadge';
import { contactsApi, schoolsApi } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import {
  SCHOOL_SEGMENTS,
  SCHOOL_SEGMENT_COLORS,
  SCHOOL_SEGMENT_LABELS,
  buildWhatsAppUrl,
  formatBrPhone,
  formatDate,
  formatInep,
  type Contact,
  type ContactRole,
  type School,
  type SchoolSegment,
} from '@/lib/types';

export default function SchoolDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const schoolId = params.id;
  const { getGroup, getLabel } = useOptions();
  const contactRoleOptions = getGroup('CONTACT_ROLE');

  const [demandModalOpen, setDemandModalOpen] = useState(false);

  // Edit school modal
  const [editSchoolOpen, setEditSchoolOpen] = useState(false);
  const [schoolName, setSchoolName] = useState('');
  const [schoolInep, setSchoolInep] = useState('');
  const [schoolPhone, setSchoolPhone] = useState('');
  const [schoolNotes, setSchoolNotes] = useState('');
  const [schoolSegments, setSchoolSegments] = useState<SchoolSegment[]>([]);
  const [savingSchool, setSavingSchool] = useState(false);
  const [schoolError, setSchoolError] = useState('');

  // Confirmação de exclusão (escola ou contato)
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'school' }
    | { kind: 'contact'; id: string; name: string }
    | null
  >(null);
  const [deletingTarget, setDeletingTarget] = useState(false);
  const [deleteTargetError, setDeleteTargetError] = useState('');

  // Contact form (create or edit)
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState<ContactRole>('DIRECTOR');
  const [contactWhatsapp, setContactWhatsapp] = useState('');
  const [additionalWhatsapps, setAdditionalWhatsapps] = useState<string[]>([]);
  const [contactEmail, setContactEmail] = useState('');
  const [contactNotes, setContactNotes] = useState('');
  const [savingContact, setSavingContact] = useState(false);
  const [contactError, setContactError] = useState('');

  const { data: school, isPending: loading } = useQuery({
    queryKey: queryKeys.schools.detail(schoolId),
    queryFn: () => schoolsApi.get(schoolId),
  });

  const invalidateSchoolData = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.schools.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.contacts.bySchool(schoolId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
    ]);

  const openEditSchool = () => {
    if (!school) return;
    setSchoolName(school.name);
    setSchoolInep(school.inepCode ? formatInep(school.inepCode) : '');
    setSchoolPhone(school.phone ? formatBrPhone(school.phone) : '');
    setSchoolNotes(school.notes || '');
    setSchoolSegments(school.segments ?? []);
    setSchoolError('');
    setEditSchoolOpen(true);
  };

  const toggleSchoolSegment = (seg: SchoolSegment) => {
    setSchoolSegments((prev) =>
      prev.includes(seg) ? prev.filter((item) => item !== seg) : [...prev, seg],
    );
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSchool(true);
    setSchoolError('');
    try {
      await schoolsApi.update(schoolId, {
        name: schoolName.trim(),
        inepCode: schoolInep ? formatInep(schoolInep) : null,
        phone: schoolPhone ? formatBrPhone(schoolPhone) : null,
        notes: schoolNotes.trim() || null,
        segments: schoolSegments,
      });
      setEditSchoolOpen(false);
      await invalidateSchoolData();
    } catch (err) {
      setSchoolError(err instanceof Error ? err.message : 'Erro ao atualizar a escola.');
    } finally {
      setSavingSchool(false);
    }
  };

  const resetContactForm = () => {
    setEditingContactId(null);
    setContactName('');
    setContactRole('DIRECTOR');
    setContactWhatsapp('');
    setAdditionalWhatsapps([]);
    setContactEmail('');
    setContactNotes('');
    setContactError('');
  };

  const startEditContact = (contact: Contact) => {
    setEditingContactId(contact.id);
    setContactName(contact.name);
    setContactRole(contact.role);
    setContactWhatsapp(contact.whatsapp ? formatBrPhone(contact.whatsapp) : '');
    setAdditionalWhatsapps(
      (contact.additionalWhatsapps || []).map((w) => formatBrPhone(w)).filter(Boolean),
    );
    setContactEmail(contact.email || '');
    setContactNotes(contact.notes || '');
    setContactError('');
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContact(true);
    setContactError('');
    try {
      const cleanedExtras = additionalWhatsapps
        .map((w) => formatBrPhone(w).trim())
        .filter(Boolean);

      if (editingContactId) {
        await contactsApi.update(editingContactId, {
          name: contactName.trim(),
          role: contactRole,
          whatsapp: contactWhatsapp ? formatBrPhone(contactWhatsapp) : null,
          additionalWhatsapps: cleanedExtras,
          email: contactEmail.trim() || null,
          notes: contactNotes.trim() || null,
        });
      } else {
        await contactsApi.create({
          name: contactName.trim(),
          role: contactRole,
          whatsapp: contactWhatsapp ? formatBrPhone(contactWhatsapp) : undefined,
          additionalWhatsapps: cleanedExtras,
          email: contactEmail.trim() || undefined,
          notes: contactNotes.trim() || undefined,
          schoolId,
        });
      }

      resetContactForm();
      await invalidateSchoolData();
    } catch (err) {
      setContactError(err instanceof Error ? err.message : 'Erro ao salvar funcionário.');
    } finally {
      setSavingContact(false);
    }
  };

  const handleDeleteContact = (id: string) => {
    const contact = school?.contacts?.find((c) => c.id === id);
    setDeleteTargetError('');
    setDeleteTarget({ kind: 'contact', id, name: contact?.name || 'este contato' });
  };

  const handleDeleteSchool = () => {
    setDeleteTargetError('');
    setDeleteTarget({ kind: 'school' });
  };

  const confirmDeleteTarget = async () => {
    if (!deleteTarget) return;
    setDeletingTarget(true);
    setDeleteTargetError('');
    try {
      if (deleteTarget.kind === 'school') {
        await schoolsApi.remove(schoolId);
        await invalidateSchoolData();
        router.replace('/escolas');
        return;
      }
      await contactsApi.remove(deleteTarget.id);
      if (editingContactId === deleteTarget.id) resetContactForm();
      setDeleteTarget(null);
      await invalidateSchoolData();
    } catch (err) {
      setDeleteTargetError(
        err instanceof Error ? err.message : 'Não foi possível concluir a exclusão.',
      );
    } finally {
      setDeletingTarget(false);
    }
  };

  if (loading) return <p className="text-sm text-slate-500">Carregando ficha da escola...</p>;
  if (!school) return <p className="text-sm text-rose-600">Escola não encontrada.</p>;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/escolas"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para Escolas
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{school.name}</h1>
          {(school.segments ?? []).length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(school.segments ?? []).map((seg) => (
                <span
                  key={seg}
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    SCHOOL_SEGMENT_COLORS[seg] || 'border-slate-200 bg-slate-100 text-slate-700'
                  }`}
                >
                  {SCHOOL_SEGMENT_LABELS[seg] || seg}
                </span>
              ))}
            </div>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
            {school.inepCode && (
              <span className="rounded bg-slate-200 px-2 py-0.5 font-mono font-semibold">
                INEP: {school.inepCode}
              </span>
            )}
            {school.neighborhood && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {school.neighborhood}
              </span>
            )}
            {school.phone && (
              <span className="flex items-center gap-1">
                <Phone className="h-3.5 w-3.5" />
                {school.phone}
              </span>
            )}
            {school.email && (
              <span className="flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" />
                {school.email}
              </span>
            )}
            {school.shifts && <span>Turnos: {school.shifts}</span>}
          </div>
          {school.notes && <p className="mt-2 text-sm text-slate-600">{school.notes}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openEditSchool}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Editar escola
          </button>
          <button
            type="button"
            onClick={() => setDemandModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            Nova Demanda desta Escola
          </button>
          <button
            type="button"
            onClick={handleDeleteSchool}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Excluir
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Contatos da Escola */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">
            Equipe / Contatos ({school.contacts?.length ?? 0})
          </h2>

          {(school.contacts || []).length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhum contato cadastrado ainda (adicione diretor, coordenador ou auxiliar ao lado).
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(school.contacts || []).map((contact) => {
                const allPhones = [contact.whatsapp, ...(contact.additionalWhatsapps || [])].filter(
                  (p): p is string => Boolean(p && p.trim()),
                );

                return (
                  <div
                    key={contact.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                            {getLabel('CONTACT_ROLE', contact.role)}
                          </span>
                          <p className="mt-1 font-bold text-slate-900">{contact.name}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditContact(contact)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
                            title="Editar funcionário"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteContact(contact.id)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Remover contato"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {allPhones.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {allPhones.map((num, idx) => (
                            <p key={`${num}-${idx}`} className="text-xs text-slate-600">
                              WhatsApp {allPhones.length > 1 ? `${idx + 1}:` : ':'} {num}
                            </p>
                          ))}
                        </div>
                      )}

                      {contact.email && (
                        <p className="mt-1 text-xs text-slate-600">E-mail: {contact.email}</p>
                      )}
                      {contact.notes && (
                        <p className="mt-1.5 text-xs text-slate-500">{contact.notes}</p>
                      )}
                    </div>

                    {allPhones.length > 0 && (
                      <div className="mt-3 space-y-1.5">
                        {allPhones.map((num, idx) => {
                          const waUrl = buildWhatsAppUrl(num);
                          if (!waUrl) return null;
                          return (
                            <a
                              key={`${waUrl}-${idx}`}
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              {allPhones.length > 1 ? `WhatsApp ${idx + 1}` : 'Abrir no WhatsApp'}
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Formulário Adicionar / Editar Funcionário */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <UserPlus className="h-4 w-4 text-brand-600" />
              {editingContactId ? 'Editar Funcionário' : 'Adicionar Funcionário'}
            </h2>
            {editingContactId && (
              <button
                type="button"
                onClick={resetContactForm}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancelar
              </button>
            )}
          </div>
          <p className="mb-3 text-xs text-slate-500">
            Campos com <span className="font-bold text-rose-600">*</span> são obrigatórios.
          </p>

          {contactError && (
            <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {contactError}
            </div>
          )}

          <form onSubmit={handleSaveContact} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Nome <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Nome completo"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Cargo <span className="text-rose-600">*</span>
              </label>
              <select
                value={contactRole}
                onChange={(e) => setContactRole(e.target.value as ContactRole)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {contactRoleOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                WhatsApp principal <span className="font-normal text-slate-400">(opcional)</span>
              </label>
              <input
                type="tel"
                inputMode="tel"
                maxLength={15}
                value={contactWhatsapp}
                onChange={(e) => setContactWhatsapp(formatBrPhone(e.target.value))}
                placeholder="(75) 99999-0000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {/* Números extras de WhatsApp */}
            <div className="space-y-2">
              {additionalWhatsapps.map((extra, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <input
                    type="tel"
                    inputMode="tel"
                    maxLength={15}
                    value={extra}
                    onChange={(e) => {
                      const next = [...additionalWhatsapps];
                      next[idx] = formatBrPhone(e.target.value);
                      setAdditionalWhatsapps(next);
                    }}
                    placeholder={`WhatsApp ${idx + 2}: (75) 99999-0000`}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setAdditionalWhatsapps(additionalWhatsapps.filter((_, i) => i !== idx))
                    }
                    title="Remover número"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setAdditionalWhatsapps([...additionalWhatsapps, ''])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar outro WhatsApp
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                E-mail <span className="font-normal text-slate-400">(opcional)</span>
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Observação <span className="font-normal text-slate-400">(opcional)</span>
              </label>
              <input
                type="text"
                value={contactNotes}
                onChange={(e) => setContactNotes(e.target.value)}
                placeholder="Ex: Turno vespertino"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingContact}
              className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {savingContact
                ? 'Salvando...'
                : editingContactId
                  ? 'Salvar Alterações'
                  : 'Salvar Contato'}
            </button>
          </form>
        </aside>
      </div>

      {/* Histórico de Demandas da Escola */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-slate-900">
          Histórico de Demandas desta Escola ({school.demands?.length ?? 0})
        </h2>
        {(school.demands || []).length === 0 ? (
          <p className="text-sm text-slate-500">Nenhuma demanda registrada para esta escola.</p>
        ) : (
          <div className="space-y-2.5">
            {(school.demands || []).map((d) => (
              <Link
                key={d.id}
                href={`/demandas/${d.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3.5 hover:border-brand-300 hover:bg-slate-50"
              >
                <div>
                  <p className="font-semibold text-slate-900">{d.title}</p>
                  <p className="text-xs text-slate-500">
                    Solicitante: {d.requesterName} • Contato em {formatDate(d.contactedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <DemandStatusBadge status={d.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Modal Editar Escola */}
      {editSchoolOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Editar Escola</h2>
              <button
                type="button"
                onClick={() => setEditSchoolOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {schoolError && (
              <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {schoolError}
              </div>
            )}

            <form onSubmit={handleSaveSchool} className="space-y-3.5">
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
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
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
                    value={schoolInep}
                    onChange={(e) => setSchoolInep(formatInep(e.target.value))}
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
                    value={schoolPhone}
                    onChange={(e) => setSchoolPhone(formatBrPhone(e.target.value))}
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
                    const checked = schoolSegments.includes(seg.value);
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
                          onChange={() => toggleSchoolSegment(seg.value)}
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
                  value={schoolNotes}
                  onChange={(e) => setSchoolNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditSchoolOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingSchool}
                  className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {savingSchool ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <QuickDemandModal
        open={demandModalOpen}
        onClose={() => setDemandModalOpen(false)}
        defaultSchoolId={school.id}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={deleteTarget?.kind === 'school' ? 'Excluir esta escola?' : 'Remover este contato?'}
        description={
          deleteTarget?.kind === 'school'
            ? `A escola "${school.name}" será removida. Demandas já registradas continuarão preservadas.`
            : `O contato "${deleteTarget?.kind === 'contact' ? deleteTarget.name : ''}" será removido desta escola.`
        }
        loading={deletingTarget}
        error={deleteTargetError}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteTarget}
      />
    </div>
  );
}

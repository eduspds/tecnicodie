'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useOptions } from '@/components/OptionsContext';
import { QuickDemandModal } from '@/components/QuickDemandModal';
import { DemandStatusBadge } from '@/components/StatusBadge';
import { contactsApi, schoolsApi } from '@/lib/api';
import {
  buildWhatsAppUrl,
  formatDate,
  type ContactRole,
  type School,
} from '@/lib/types';

export default function SchoolDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const schoolId = params.id;
  const { getGroup, getLabel } = useOptions();
  const contactRoleOptions = getGroup('CONTACT_ROLE');

  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);
  const [demandModalOpen, setDemandModalOpen] = useState(false);

  // New contact form
  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState<ContactRole>('DIRECTOR');
  const [contactWhatsapp, setContactWhatsapp] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactNotes, setContactNotes] = useState('');
  const [savingContact, setSavingContact] = useState(false);

  const loadSchool = useCallback(async () => {
    try {
      const data = await schoolsApi.get(schoolId);
      setSchool(data);
    } finally {
      setLoading(false);
    }
  }, [schoolId]);

  useEffect(() => {
    loadSchool();
  }, [loadSchool]);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContact(true);
    try {
      await contactsApi.create({
        name: contactName,
        role: contactRole,
        whatsapp: contactWhatsapp || undefined,
        email: contactEmail || undefined,
        notes: contactNotes || undefined,
        schoolId,
      });
      setContactName('');
      setContactWhatsapp('');
      setContactEmail('');
      setContactNotes('');
      await loadSchool();
    } finally {
      setSavingContact(false);
    }
  };

  const handleDeleteContact = async (id: string) => {
    if (!window.confirm('Remover este contato?')) return;
    await contactsApi.remove(id);
    await loadSchool();
  };

  const handleDeleteSchool = async () => {
    if (!window.confirm('Deseja excluir esta escola? As demandas existentes serão mantidas.'))
      return;
    await schoolsApi.remove(schoolId);
    router.replace('/escolas');
  };

  if (loading) return <p className="text-sm text-slate-500">Carregando ficha da escola...</p>;
  if (!school) return <p className="text-sm text-rose-600">Escola não encontrada.</p>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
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

        <div className="flex items-center gap-2">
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
                const waUrl = buildWhatsAppUrl(contact.whatsapp);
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
                        <button
                          type="button"
                          onClick={() => handleDeleteContact(contact.id)}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Remover contato"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {contact.whatsapp && (
                        <p className="mt-1.5 text-xs text-slate-600">WhatsApp: {contact.whatsapp}</p>
                      )}
                      {contact.email && (
                        <p className="text-xs text-slate-600">E-mail: {contact.email}</p>
                      )}
                      {contact.notes && (
                        <p className="mt-1.5 text-xs text-slate-500">{contact.notes}</p>
                      )}
                    </div>

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Abrir no WhatsApp
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Formulário Adicionar Contato */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-1 flex items-center gap-2 text-base font-bold text-slate-900">
            <UserPlus className="h-4 w-4 text-brand-600" />
            Adicionar Funcionário
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Campos com <span className="font-bold text-rose-600">*</span> são obrigatórios.
          </p>
          <form onSubmit={handleAddContact} className="space-y-3">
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
                WhatsApp <span className="font-normal text-slate-400">(opcional)</span>
              </label>
              <input
                type="text"
                value={contactWhatsapp}
                onChange={(e) => setContactWhatsapp(e.target.value)}
                placeholder="(75) 99999-0000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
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
              {savingContact ? 'Salvando...' : 'Salvar Contato'}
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

      <QuickDemandModal
        open={demandModalOpen}
        onClose={() => setDemandModalOpen(false)}
        onCreated={loadSchool}
        defaultSchoolId={school.id}
      />
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Lock,
  Pencil,
  Plus,
  Settings,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { useOptions } from '@/components/OptionsContext';
import { authApi, getStoredUser, getToken, optionsApi, updateStoredUser } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import {
  OPTION_COLOR_CLASSES,
  OPTION_COLOR_OPTIONS,
  type AppOption,
  type ManagedUser,
  type OptionGroup,
  type User,
  type UserRole,
} from '@/lib/types';

const GROUP_META: {
  key: OptionGroup;
  section: string;
  title: string;
  description: string;
  hasColors?: boolean;
}[] = [
  {
    key: 'DEMAND_STATUS',
    section: 'Demandas',
    title: 'Status das Demandas',
    description:
      'Define as opções de andamento e as colunas do Kanban. A opção "Resolvida" é reservada para o arquivamento automático.',
    hasColors: true,
  },
  {
    key: 'DEMAND_CATEGORY',
    section: 'Demandas',
    title: 'Categorias de Demandas',
    description: 'Assuntos recorrentes para classificar suas demandas (ex: Reset de Senha, Sistema).',
  },
  {
    key: 'DEMAND_CHANNEL',
    section: 'Demandas',
    title: 'Canais de Atendimento',
    description: 'Meios por onde escolas e responsáveis entram em contato (ex: WhatsApp, Presencial).',
  },
  {
    key: 'REQUESTER_TYPE',
    section: 'Demandas',
    title: 'Perfil do Solicitante',
    description: 'Quem solicitou o atendimento (ex: Diretor, Professor, Mãe / Pai).',
  },
  {
    key: 'CONTACT_ROLE',
    section: 'Escolas',
    title: 'Cargos de Funcionários',
    description: 'Cargos exibidos na ficha das escolas ao cadastrar sua equipe de contato.',
  },
  {
    key: 'KNOWLEDGE_CATEGORY',
    section: 'Meu Guia DIE',
    title: 'Categorias do Guia',
    description: 'Abas para organizar regras, portarias, carga horária e anotações.',
  },
];

export default function ConfiguracoesPage() {
  const queryClient = useQueryClient();
  const { getGroup, reloadOptions, loading } = useOptions();
  const [activeTab, setActiveTab] = useState<OptionGroup | 'USERS'>('DEMAND_STATUS');

  const [newLabel, setNewLabel] = useState('');
  const [newColor, setNewColor] = useState('sky');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editColor, setEditColor] = useState('slate');
  const [savingId, setSavingId] = useState<string | null>(null);

  // Modal de confirmação de exclusão de opção
  const [deleteOptionTarget, setDeleteOptionTarget] = useState<AppOption | null>(null);
  const [deletingOption, setDeletingOption] = useState(false);

  // Gestão de contas (somente ADMIN)
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRole, setUserRole] = useState<UserRole>('TECHNICIAN');
  const [creatingUser, setCreatingUser] = useState(false);
  const [deleteUserTarget, setDeleteUserTarget] = useState<ManagedUser | null>(null);
  const [deletingUser, setDeletingUser] = useState(false);

  // Modal de edição de usuário
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserEmail, setEditUserEmail] = useState('');
  const [editUserPassword, setEditUserPassword] = useState('');
  const [editUserRole, setEditUserRole] = useState<UserRole>('TECHNICIAN');
  const [savingUserEdit, setSavingUserEdit] = useState(false);
  const [editUserError, setEditUserError] = useState('');

  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const { data: currentUser = null } = useQuery<User | null>({
    queryKey: queryKeys.auth.me(),
    queryFn: () => authApi.me(),
    enabled: Boolean(getToken()),
    staleTime: 5 * 60 * 1000,
    initialData: () => getStoredUser() ?? undefined,
  });

  const {
    data: users = [],
    isPending: loadingUsers,
    error: usersError,
  } = useQuery({
    queryKey: queryKeys.auth.users(),
    queryFn: () => authApi.listUsers(),
    enabled: activeTab === 'USERS' && currentUser?.role === 'ADMIN',
  });

  useEffect(() => {
    if (usersError) {
      setError(usersError instanceof Error ? usersError.message : 'Erro ao carregar usuários.');
    }
  }, [usersError]);

  const invalidateUsers = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.auth.users() });

  const activeGroup: OptionGroup = activeTab === 'USERS' ? 'DEMAND_STATUS' : activeTab;
  const currentMeta = GROUP_META.find((g) => g.key === activeGroup) || GROUP_META[0];
  const groupItems = getGroup(activeGroup);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newLabel.trim();
    if (!cleaned) return;
    setCreating(true);
    setError('');
    setFeedback('');

    try {
      await optionsApi.create({
        group: activeGroup,
        label: cleaned,
        color: currentMeta.hasColors ? newColor : 'slate',
      });
      setNewLabel('');
      await reloadOptions();
      setFeedback('Opção adicionada com sucesso.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível adicionar a opção.');
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (item: AppOption) => {
    setEditingId(item.id);
    setEditLabel(item.label);
    setEditColor(item.color || 'slate');
    setError('');
    setFeedback('');
  };

  const handleSaveEdit = async (item: AppOption) => {
    const cleaned = editLabel.trim();
    if (!cleaned) return;
    setSavingId(item.id);
    setError('');

    try {
      await optionsApi.update(item.id, {
        label: cleaned,
        ...(currentMeta.hasColors ? { color: editColor } : {}),
      });
      setEditingId(null);
      await reloadOptions();
      setFeedback('Opção atualizada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar opção.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = (item: AppOption) => {
    if (item.isSystem) return;
    setError('');
    setFeedback('');
    setDeleteOptionTarget(item);
  };

  const confirmDeleteOption = async () => {
    if (!deleteOptionTarget) return;
    setDeletingOption(true);
    setError('');
    setFeedback('');
    try {
      await optionsApi.remove(deleteOptionTarget.id);
      setDeleteOptionTarget(null);
      await reloadOptions();
      setFeedback('Opção excluída.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir opção.');
      setDeleteOptionTarget(null);
    } finally {
      setDeletingOption(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    setError('');
    setFeedback('');
    try {
      await authApi.createUser({
        name: userName.trim(),
        email: userEmail.trim(),
        password: userPassword,
        role: userRole,
      });
      setUserName('');
      setUserEmail('');
      setUserPassword('');
      setUserRole('TECHNICIAN');
      setFeedback('Conta criada com sucesso! O usuário já pode acessar a plataforma.');
      await invalidateUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar a conta.');
    } finally {
      setCreatingUser(false);
    }
  };

  const openEditUserModal = (user: ManagedUser) => {
    setEditingUser(user);
    setEditUserName(user.name);
    setEditUserEmail(user.email);
    setEditUserPassword('');
    setEditUserRole(user.role);
    setEditUserError('');
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditUserError('');
    setFeedback('');

    const trimmedPassword = editUserPassword.trim();
    if (trimmedPassword && trimmedPassword.length < 6) {
      setEditUserError('A nova senha deve ter ao menos 6 caracteres.');
      return;
    }

    setSavingUserEdit(true);
    try {
      const updated = await authApi.updateUser(editingUser.id, {
        name: editUserName.trim(),
        email: editUserEmail.trim(),
        role: editUserRole,
        ...(trimmedPassword ? { password: trimmedPassword } : {}),
      });

      if (currentUser && updated.id === currentUser.id) {
        const nextSelf: User = {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          role: updated.role,
        };
        queryClient.setQueryData(queryKeys.auth.me(), nextSelf);
        updateStoredUser(nextSelf);
      }

      setEditingUser(null);
      setFeedback(
        trimmedPassword
          ? 'Conta atualizada e nova senha definida com sucesso.'
          : 'Conta atualizada com sucesso.',
      );
      await invalidateUsers();
    } catch (err) {
      setEditUserError(err instanceof Error ? err.message : 'Não foi possível atualizar a conta.');
    } finally {
      setSavingUserEdit(false);
    }
  };

  const confirmDeleteUser = async () => {
    if (!deleteUserTarget) return;
    setDeletingUser(true);
    setError('');
    setFeedback('');
    try {
      await authApi.deleteUser(deleteUserTarget.id);
      setDeleteUserTarget(null);
      setFeedback('Conta removida com sucesso.');
      await invalidateUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível excluir a conta.');
      setDeleteUserTarget(null);
    } finally {
      setDeletingUser(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= groupItems.length) return;

    const current = groupItems[index];
    const target = groupItems[targetIndex];
    if (current.isSystem || target.isSystem) return;

    setError('');
    try {
      const currentOrder = current.sortOrder || index + 1;
      const targetOrder = target.sortOrder || targetIndex + 1;
      await Promise.all([
        optionsApi.update(current.id, { sortOrder: targetOrder === currentOrder ? targetIndex + 1 : targetOrder }),
        optionsApi.update(target.id, { sortOrder: currentOrder === targetOrder ? index + 1 : currentOrder }),
      ]);
      await reloadOptions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível reordenar.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <Settings className="h-6 w-6 text-brand-600" />
          Configurações da Plataforma
        </h1>
        <p className="text-sm text-slate-500">
          Personalize status, categorias, canais, perfis e cargos conforme a necessidade da sua
          rotina na DIE.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Menu de grupos */}
        <aside className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {GROUP_META.map((group) => {
            const active = activeTab === group.key;
            return (
              <button
                key={group.key}
                type="button"
                onClick={() => {
                  setActiveTab(group.key);
                  setEditingId(null);
                  setError('');
                  setFeedback('');
                }}
                className={`shrink-0 rounded-xl border px-3.5 py-2.5 text-left transition lg:w-full ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    active ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  {group.section}
                </p>
                <p className="text-sm font-semibold">{group.title}</p>
              </button>
            );
          })}

          {currentUser?.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('USERS');
                setEditingId(null);
                setError('');
                setFeedback('');
              }}
              className={`shrink-0 rounded-xl border px-3.5 py-2.5 text-left transition lg:w-full ${
                activeTab === 'USERS'
                  ? 'border-brand-700 bg-brand-700 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <p
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  activeTab === 'USERS' ? 'text-brand-100' : 'text-brand-600'
                }`}
              >
                Administração
              </p>
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Users className="h-4 w-4" />
                Usuários / Contas
              </p>
            </button>
          )}
        </aside>

        {/* Painel do grupo selecionado */}
        {activeTab === 'USERS' && currentUser?.role === 'ADMIN' ? (
          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
                Administração
              </p>
              <h2 className="text-lg font-bold text-slate-900">Gerenciamento de Contas</h2>
              <p className="mt-1 text-sm text-slate-500">
                Crie e gerencie os acessos dos técnicos da DIE. O cadastro público fica desabilitado
                na tela de login.
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            {feedback && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
                {feedback}
              </div>
            )}

            <form
              onSubmit={handleCreateUser}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <p className="text-xs text-slate-500">
                Campos marcados com <span className="font-bold text-rose-600">*</span> são
                obrigatórios.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Nome completo <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="Ex: Ledy Kleia"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    E-mail de acesso <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    placeholder="colega@seduc.feiradesantana.ba.gov.br"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Senha inicial (mín. 6 caracteres) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={userPassword}
                    onChange={(e) => setUserPassword(e.target.value)}
                    placeholder="Defina uma senha inicial"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Perfil <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value as UserRole)}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  >
                    <option value="TECHNICIAN">Técnico DIE</option>
                    <option value="ADMIN">Administrador</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  <UserPlus className="h-4 w-4" />
                  {creatingUser ? 'Criando conta...' : 'Criar Conta'}
                </button>
              </div>
            </form>

            {loadingUsers ? (
              <p className="text-sm text-slate-500">Carregando contas cadastradas...</p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {users.map((u) => {
                  const isSelf = u.id === currentUser.id;
                  return (
                    <div
                      key={u.id}
                      className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">{u.name}</span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              u.role === 'ADMIN'
                                ? 'border-brand-200 bg-brand-50 text-brand-700'
                                : 'border-slate-200 bg-slate-100 text-slate-700'
                            }`}
                          >
                            {u.role === 'ADMIN' && <Shield className="h-3 w-3" />}
                            {u.role === 'ADMIN' ? 'Administrador' : 'Técnico'}
                          </span>
                          {isSelf && (
                            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                              Você
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-slate-500">{u.email}</p>
                        {u._count && (
                          <p className="text-[11px] text-slate-400">
                            {u._count.demands} demanda(s) • {u._count.knowledgeArticles} conteúdo(s)
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditUserModal(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => setDeleteUserTarget(u)}
                          title={isSelf ? 'Você não pode excluir sua própria conta' : 'Excluir conta'}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Excluir
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
              {currentMeta.section}
            </p>
            <h2 className="text-lg font-bold text-slate-900">{currentMeta.title}</h2>
            <p className="mt-1 text-sm text-slate-500">{currentMeta.description}</p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          {feedback && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
              {feedback}
            </div>
          )}

          {/* Adicionar nova opção */}
          <form onSubmit={handleAdd} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="mb-3 text-xs text-slate-500">
              Campos marcados com <span className="font-bold text-rose-600">*</span> são
              obrigatórios.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className={currentMeta.hasColors ? 'sm:col-span-6' : 'sm:col-span-9'}>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Nome da nova opção <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Ex: Aguardando TI, Reunião pedagógica..."
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              {currentMeta.hasColors && (
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Cor <span className="font-normal normal-case text-slate-400">(opcional)</span>
                  </label>
                  <select
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  >
                    {OPTION_COLOR_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-end sm:col-span-3">
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {creating ? 'Adicionando...' : 'Adicionar'}
                </button>
              </div>
            </div>
          </form>

          {/* Lista de opções */}
          {loading ? (
            <p className="text-sm text-slate-500">Carregando opções...</p>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {groupItems.map((item, idx) => {
                const isEditing = editingId === item.id;
                const badgeClass = OPTION_COLOR_CLASSES[item.color] || OPTION_COLOR_CLASSES.slate;
                const canMoveUp = idx > 0 && !item.isSystem && !groupItems[idx - 1]?.isSystem;
                const canMoveDown =
                  idx < groupItems.length - 1 &&
                  !item.isSystem &&
                  !groupItems[idx + 1]?.isSystem;

                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center"
                  >
                    {isEditing ? (
                      <div className="flex flex-1 flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          className="h-9 flex-1 rounded-lg border border-slate-300 px-3 text-sm"
                        />
                        {currentMeta.hasColors && (
                          <select
                            value={editColor}
                            onChange={(e) => setEditColor(e.target.value)}
                            className="h-9 rounded-lg border border-slate-300 px-2.5 text-sm"
                          >
                            {OPTION_COLOR_OPTIONS.map((c) => (
                              <option key={c.value} value={c.value}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          disabled={savingId === item.id}
                          onClick={() => handleSaveEdit(item)}
                          className="inline-flex h-9 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Salvar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
                          >
                            {item.label}
                          </span>
                          {item.isSystem && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              <Lock className="h-3 w-3" />
                              Sistema (Arquivamento)
                            </span>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={!canMoveUp}
                            onClick={() => handleMove(idx, -1)}
                            title="Mover para cima"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={!canMoveDown}
                            onClick={() => handleMove(idx, 1)}
                            title="Mover para baixo"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            title="Editar nome/cor"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={item.isSystem}
                            onClick={() => handleDelete(item)}
                            title={
                              item.isSystem
                                ? 'Opção reservada do sistema'
                                : 'Excluir opção'
                            }
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
        )}
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteOptionTarget)}
        title="Excluir esta opção?"
        description={`A opção "${deleteOptionTarget?.label || ''}" será removida das listas de seleção. Registros antigos que já a utilizam serão preservados.`}
        loading={deletingOption}
        onClose={() => setDeleteOptionTarget(null)}
        onConfirm={confirmDeleteOption}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteUserTarget)}
        title="Excluir conta de usuário?"
        description={`A conta "${deleteUserTarget?.name || ''}" (${deleteUserTarget?.email || ''}) e todos os seus dados pessoais serão removidos permanentemente.`}
        loading={deletingUser}
        onClose={() => setDeleteUserTarget(null)}
        onConfirm={confirmDeleteUser}
      />

      {/* Modal Editar Usuário */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Editar Conta de Usuário</h2>
                <p className="text-xs text-slate-500">
                  Altere dados cadastrais, perfil de acesso ou defina uma nova senha.
                </p>
              </div>
              <button
                type="button"
                disabled={savingUserEdit}
                onClick={() => setEditingUser(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editUserError && (
              <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {editUserError}
              </div>
            )}

            <form onSubmit={handleSaveEditUser} className="space-y-3.5">
              <p className="text-xs text-slate-500">
                Campos marcados com <span className="font-bold text-rose-600">*</span> são
                obrigatórios.
              </p>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Nome completo <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editUserName}
                  onChange={(e) => setEditUserName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  E-mail de acesso <span className="text-rose-600">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={editUserEmail}
                  onChange={(e) => setEditUserEmail(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Perfil de acesso <span className="text-rose-600">*</span>
                </label>
                <select
                  value={editUserRole}
                  disabled={editingUser.id === currentUser?.id}
                  onChange={(e) => setEditUserRole(e.target.value as UserRole)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                >
                  <option value="TECHNICIAN">Técnico DIE</option>
                  <option value="ADMIN">Administrador</option>
                </select>
                {editingUser.id === currentUser?.id && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Você não pode remover seu próprio perfil de administrador.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Nova senha{' '}
                  <span className="font-normal normal-case text-slate-400">(opcional)</span>
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={editUserPassword}
                  onChange={(e) => setEditUserPassword(e.target.value)}
                  placeholder="Deixe em branco para manter a senha atual"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  disabled={savingUserEdit}
                  onClick={() => setEditingUser(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingUserEdit}
                  className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {savingUserEdit ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

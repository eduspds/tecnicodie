export type UserRole = 'TECHNICIAN' | 'ADMIN';
export type ContactRole = string;
export type RequesterType = string;
export type DemandCategory = string;
export type DemandStatus = string;
export type DemandPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type DemandChannel = string;
export type SacStatus = 'NONE' | 'PENDING' | 'IN_ANALYSIS' | 'RESOLVED';
export type DemandEntryType =
  | 'WHATSAPP_LOG'
  | 'NOTE'
  | 'BOSS_VALIDATION'
  | 'SAC_UPDATE'
  | 'STATUS_CHANGE';
export type KnowledgeCategory = string;

export type OptionGroup =
  | 'DEMAND_STATUS'
  | 'DEMAND_CATEGORY'
  | 'DEMAND_CHANNEL'
  | 'REQUESTER_TYPE'
  | 'CONTACT_ROLE'
  | 'KNOWLEDGE_CATEGORY';

export interface AppOption {
  id: string;
  group: OptionGroup;
  value: string;
  label: string;
  color: string;
  sortOrder: number;
  isSystem: boolean;
}

export const OPTION_COLOR_CLASSES: Record<string, string> = {
  sky: 'bg-sky-100 text-sky-800 border-sky-200',
  indigo: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  amber: 'bg-amber-100 text-amber-800 border-amber-200',
  purple: 'bg-purple-100 text-purple-800 border-purple-200',
  orange: 'bg-orange-100 text-orange-800 border-orange-200',
  emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rose: 'bg-rose-100 text-rose-800 border-rose-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const OPTION_COLOR_OPTIONS = [
  { value: 'sky', label: 'Azul Claro' },
  { value: 'indigo', label: 'Índigo' },
  { value: 'amber', label: 'Âmbar / Amarelo' },
  { value: 'purple', label: 'Roxo' },
  { value: 'orange', label: 'Laranja' },
  { value: 'emerald', label: 'Verde' },
  { value: 'rose', label: 'Vermelho' },
  { value: 'slate', label: 'Cinza' },
];

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface ManagedUser extends User {
  createdAt: string;
  _count?: {
    demands: number;
    knowledgeArticles: number;
  };
}

export type SchoolSegment =
  | 'EDUCACAO_INFANTIL'
  | 'ANOS_INICIAIS'
  | 'ANOS_FINAIS'
  | 'ZONA_RURAL';

export const SCHOOL_SEGMENTS: {
  value: SchoolSegment;
  label: string;
  shortLabel: string;
  badgeClass: string;
}[] = [
  {
    value: 'EDUCACAO_INFANTIL',
    label: 'Educação Infantil',
    shortLabel: 'Ed. Infantil',
    badgeClass: 'bg-pink-100 text-pink-800 border-pink-200',
  },
  {
    value: 'ANOS_INICIAIS',
    label: 'Anos Iniciais (1º ao 5º)',
    shortLabel: 'Anos Iniciais',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  {
    value: 'ANOS_FINAIS',
    label: 'Anos Finais (6º ao 9º)',
    shortLabel: 'Anos Finais',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  {
    value: 'ZONA_RURAL',
    label: 'Zona Rural',
    shortLabel: 'Zona Rural',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
];

export const SCHOOL_SEGMENT_LABELS: Record<SchoolSegment, string> = {
  EDUCACAO_INFANTIL: 'Educação Infantil',
  ANOS_INICIAIS: 'Anos Iniciais',
  ANOS_FINAIS: 'Anos Finais',
  ZONA_RURAL: 'Zona Rural',
};

export const SCHOOL_SEGMENT_COLORS: Record<SchoolSegment, string> = {
  EDUCACAO_INFANTIL: 'bg-pink-100 text-pink-800 border-pink-200',
  ANOS_INICIAIS: 'bg-sky-100 text-sky-800 border-sky-200',
  ANOS_FINAIS: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  ZONA_RURAL: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export interface School {
  id: string;
  name: string;
  inepCode?: string | null;
  neighborhood?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  shifts?: string | null;
  notes?: string | null;
  segments?: SchoolSegment[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    contacts: number;
    demands: number;
  };
  contacts?: Contact[];
  demands?: Demand[];
}

export interface Contact {
  id: string;
  name: string;
  role: ContactRole;
  whatsapp?: string | null;
  additionalWhatsapps?: string[];
  email?: string | null;
  notes?: string | null;
  schoolId?: string | null;
  school?: { id: string; name: string } | null;
}

export interface DemandEntry {
  id: string;
  demandId: string;
  type: DemandEntryType;
  content: string;
  occurredAt: string;
  createdAt: string;
}

export interface Demand {
  id: string;
  title: string;
  description: string;
  proposedResolution?: string | null;
  requesterName: string;
  requesterType: RequesterType;
  category: DemandCategory;
  status: DemandStatus;
  priority: DemandPriority;
  channel: DemandChannel;
  contactedAt: string;
  dueDate?: string | null;
  hasSac: boolean;
  sacStatus: SacStatus;
  sacEmailSubject?: string | null;
  sacEmailRecipient?: string | null;
  sacEmailSentAt?: string | null;
  sacProtocol?: string | null;
  sacNotes?: string | null;
  sacResolvedAt?: string | null;
  sacResolutionResponse?: string | null;
  resolvedAt?: string | null;
  schoolId?: string | null;
  school?: { id: string; name: string; neighborhood?: string | null } | null;
  contactId?: string | null;
  contact?: { id: string; name: string; role: ContactRole; whatsapp?: string | null } | null;
  entries?: DemandEntry[];
  _count?: { entries: number };
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  category: KnowledgeCategory;
  referenceCode?: string | null;
  effectiveYear?: number | null;
  content: string;
  tags: string[];
  externalUrl?: string | null;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SchoolOption {
  id: string;
  name: string;
  inepCode?: string | null;
  segments?: SchoolSegment[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SchoolsPaginatedResponse extends PaginatedResponse<School> {
  unassignedCount?: number;
}

export interface DemandsPaginatedResponse extends PaginatedResponse<Demand> {
  tabCounts?: {
    active: number;
    archived: number;
  };
  sacCounts?: {
    total: number;
    pending: number;
    resolved: number;
  };
}

export interface DashboardSummary {
  countsByStatus: Record<DemandStatus, number>;
  activeDemandsCount: number;
  pendingSacCount: number;
  schoolsCount: number;
  recentActiveDemands: Demand[];
  waitingBoss: Demand[];
  pendingSac: Demand[];
  pinnedArticles: KnowledgeArticle[];
}

export const CONTACT_ROLE_LABELS: Record<ContactRole, string> = {
  DIRECTOR: 'Diretor(a)',
  COORDINATOR: 'Coordenador(a)',
  TEACHER: 'Professor(a)',
  ADMIN_ASSISTANT: 'Aux. Administrativo',
  OTHER: 'Outro',
};

export const REQUESTER_TYPE_LABELS: Record<RequesterType, string> = {
  DIRECTOR: 'Diretor(a)',
  COORDINATOR: 'Coordenador(a)',
  TEACHER: 'Professor(a)',
  ADMIN_ASSISTANT: 'Aux. Administrativo',
  PARENT_GUARDIAN: 'Mãe / Pai / Responsável',
  OTHER: 'Outro',
};

export const DEMAND_CATEGORY_LABELS: Record<DemandCategory, string> = {
  PASSWORD_RESET: 'Reset de Senha / Acesso',
  SYSTEM_ERROR: 'Erro no Sistema',
  CALENDAR: 'Calendário Escolar',
  WORKLOAD: 'Carga Horária / Disciplinas',
  ENROLLMENT: 'Matrícula / Turmas',
  OTHER: 'Outros',
};

export const DEMAND_STATUS_LABELS: Record<DemandStatus, string> = {
  OPEN: 'Aberta',
  IN_PROGRESS: 'Em andamento',
  WAITING_BOSS: 'Aguardando chefia',
  SAC_OPENED: 'SAC aberto',
  WAITING_SCHOOL: 'Aguardando escola',
  RESOLVED: 'Resolvida',
};

export const DEMAND_STATUS_COLORS: Record<DemandStatus, string> = {
  OPEN: 'bg-sky-100 text-sky-800 border-sky-200',
  IN_PROGRESS: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  WAITING_BOSS: 'bg-amber-100 text-amber-800 border-amber-200',
  SAC_OPENED: 'bg-purple-100 text-purple-800 border-purple-200',
  WAITING_SCHOOL: 'bg-orange-100 text-orange-800 border-orange-200',
  RESOLVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export const DEMAND_PRIORITY_LABELS: Record<DemandPriority, string> = {
  LOW: 'Baixa',
  MEDIUM: 'Média',
  HIGH: 'Alta',
  URGENT: 'Urgente',
};

export const DEMAND_PRIORITY_COLORS: Record<DemandPriority, string> = {
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  MEDIUM: 'bg-blue-50 text-blue-700 border-blue-200',
  HIGH: 'bg-orange-100 text-orange-800 border-orange-200',
  URGENT: 'bg-rose-100 text-rose-800 border-rose-200',
};

export const DEMAND_CHANNEL_LABELS: Record<DemandChannel, string> = {
  WHATSAPP: 'WhatsApp',
  IN_PERSON: 'Presencial',
  EMAIL: 'E-mail',
  PHONE: 'Telefone',
  OTHER: 'Outro',
};

export const SAC_STATUS_LABELS: Record<SacStatus, string> = {
  NONE: 'Sem SAC',
  PENDING: 'Pendente',
  IN_ANALYSIS: 'Pendente',
  RESOLVED: 'Finalizado',
};

export const SAC_STATUS_COLORS: Record<SacStatus, string> = {
  NONE: 'bg-slate-100 text-slate-600 border-slate-200',
  PENDING: 'bg-rose-100 text-rose-800 border-rose-200',
  IN_ANALYSIS: 'bg-rose-100 text-rose-800 border-rose-200',
  RESOLVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export const ENTRY_TYPE_LABELS: Record<DemandEntryType, string> = {
  WHATSAPP_LOG: 'Mensagem do WhatsApp',
  NOTE: 'Anotação interna',
  BOSS_VALIDATION: 'Validação da Chefia',
  SAC_UPDATE: 'Atualização de SAC',
  STATUS_CHANGE: 'Mudança de Status',
};

export const KNOWLEDGE_CATEGORY_LABELS: Record<KnowledgeCategory, string> = {
  AGE_CUTOFF: 'Idades por Série / Data de Corte',
  CALENDAR: 'Calendário Escolar & Prazos',
  WORKLOAD: 'Carga Horária & Disciplinas',
  LAW_ORDINANCE: 'Leis & Portarias',
  SYSTEM_TUTORIAL: 'Sistema / Passo a Passo',
  GENERAL_NOTE: 'Anotações Gerais',
};

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toDateInputValue(value?: string | null): string {
  if (!value) return '';
  return value.slice(0, 10);
}

export function getLocalTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDueDateBadge(
  dueDate?: string | null,
  status?: DemandStatus,
): { label: string; className: string } | null {
  if (!dueDate || status === 'RESOLVED') return null;
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return null;

  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const dueUtc = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  const diffDays = Math.round((dueUtc - todayUtc) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      label: `Atrasada (${Math.abs(diffDays)}d)`,
      className: 'bg-rose-100 text-rose-800 border border-rose-200',
    };
  }
  if (diffDays === 0) {
    return {
      label: 'Vence hoje',
      className: 'bg-rose-100 text-rose-800 border border-rose-200',
    };
  }
  if (diffDays <= 3) {
    return {
      label: `Vence em ${diffDays}d`,
      className: 'bg-amber-100 text-amber-800 border border-amber-200',
    };
  }
  return {
    label: `Prazo ${formatDate(dueDate)}`,
    className: 'bg-slate-100 text-slate-700 border border-slate-200',
  };
}

export function buildWhatsAppUrl(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  const withCountry = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${withCountry}`;
}

export function formatInep(value: string): string {
  return value.replace(/\D/g, '').slice(0, 8);
}

export function formatBrPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

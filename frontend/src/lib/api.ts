import type {
  AppOption,
  Contact,
  ContactRole,
  DashboardSummary,
  Demand,
  DemandCategory,
  DemandChannel,
  DemandEntry,
  DemandEntryType,
  DemandPriority,
  DemandStatus,
  DemandsPaginatedResponse,
  KnowledgeArticle,
  KnowledgeCategory,
  ManagedUser,
  OptionGroup,
  PaginatedResponse,
  RequesterType,
  SacStatus,
  School,
  SchoolOption,
  SchoolSegment,
  SchoolsPaginatedResponse,
  User,
  UserRole,
} from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const TOKEN_KEY = 'die_hub_token';
const USER_KEY = 'die_hub_user';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function saveAuthSession(accessToken: string, user: User) {
  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function updateStoredUser(user: User) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  if (response.status === 401 && typeof window !== 'undefined') {
    clearAuthSession();
    if (!window.location.pathname.startsWith('/login')) {
      window.location.href = '/login';
    }
  }

  if (!response.ok) {
    let message = `Erro na requisição (${response.status})`;
    try {
      const data = (await response.json()) as { message?: string | string[] };
      if (Array.isArray(data.message)) {
        message = data.message.join(' ');
      } else if (data.message) {
        message = data.message;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function toQueryString(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '' && value !== null) {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const authApi = {
  login: (email: string, password: string) =>
    apiFetch<{ accessToken: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => apiFetch<User>('/auth/me'),
  listUsers: () => apiFetch<ManagedUser[]>('/auth/users'),
  createUser: (data: { name: string; email: string; password: string; role?: UserRole }) =>
    apiFetch<ManagedUser>('/auth/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateUser: (
    id: string,
    data: { name?: string; email?: string; password?: string; role?: UserRole },
  ) =>
    apiFetch<ManagedUser>(`/auth/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteUser: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/auth/users/${id}`, { method: 'DELETE' }),
};

export const dashboardApi = {
  getSummary: (filters?: { from?: string; to?: string }) =>
    apiFetch<DashboardSummary>(`/dashboard/summary${toQueryString(filters ?? {})}`),
};

export const schoolsApi = {
  options: (segment?: string) =>
    apiFetch<SchoolOption[]>(`/schools/options${toQueryString({ segment })}`),
  list: (filters?: { search?: string; segment?: string; page?: number; limit?: number }) =>
    apiFetch<SchoolsPaginatedResponse>(`/schools${toQueryString(filters ?? {})}`),
  bulkAssignSegments: (data: {
    schoolIds?: string[];
    applyToUnassigned?: boolean;
    segments: SchoolSegment[];
    mode?: 'ADD' | 'REPLACE';
  }) =>
    apiFetch<{ updatedCount: number }>('/schools/bulk-segments', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  get: (id: string) => apiFetch<School>(`/schools/${id}`),
  create: (data: Partial<School> & { name: string }) =>
    apiFetch<School>('/schools', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<School>) =>
    apiFetch<School>(`/schools/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id: string) => apiFetch<{ deleted: boolean }>(`/schools/${id}`, { method: 'DELETE' }),
};

export const contactsApi = {
  list: (filters?: { schoolId?: string; role?: ContactRole; search?: string }) =>
    apiFetch<Contact[]>(`/contacts${toQueryString(filters ?? {})}`),
  create: (data: {
    name: string;
    role: ContactRole;
    whatsapp?: string;
    additionalWhatsapps?: string[];
    email?: string;
    notes?: string;
    schoolId?: string;
  }) => apiFetch<Contact>('/contacts', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Contact>) =>
    apiFetch<Contact>(`/contacts/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/contacts/${id}`, { method: 'DELETE' }),
};

export interface CreateDemandPayload {
  title: string;
  description: string;
  proposedResolution?: string;
  requesterName: string;
  requesterType?: RequesterType;
  category?: DemandCategory;
  status?: DemandStatus;
  priority?: DemandPriority;
  channel?: DemandChannel;
  contactedAt?: string;
  dueDate?: string | null;
  hasSac?: boolean;
  sacStatus?: SacStatus;
  sacEmailSubject?: string | null;
  sacEmailRecipient?: string | null;
  sacEmailSentAt?: string | null;
  sacProtocol?: string | null;
  sacNotes?: string | null;
  sacResolvedAt?: string | null;
  sacResolutionResponse?: string | null;
  schoolId?: string | null;
  contactId?: string | null;
  initialWhatsappLog?: string;
}

export const demandsApi = {
  list: (filters?: {
    status?: DemandStatus;
    archived?: 'true' | 'false';
    category?: DemandCategory;
    priority?: DemandPriority;
    schoolId?: string;
    hasSac?: string;
    sacPending?: 'true';
    sacStatus?: SacStatus;
    search?: string;
    page?: number;
    limit?: number;
  }) => apiFetch<DemandsPaginatedResponse>(`/demands${toQueryString(filters ?? {})}`),
  get: (id: string) => apiFetch<Demand>(`/demands/${id}`),
  create: (data: CreateDemandPayload) =>
    apiFetch<Demand>('/demands', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<CreateDemandPayload>) =>
    apiFetch<Demand>(`/demands/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  addEntry: (id: string, data: { type: DemandEntryType; content: string; occurredAt?: string }) =>
    apiFetch<DemandEntry>(`/demands/${id}/entries`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/demands/${id}`, { method: 'DELETE' }),
};

export const knowledgeApi = {
  list: (filters?: {
    category?: KnowledgeCategory;
    effectiveYear?: string;
    search?: string;
    pinnedOnly?: boolean;
    page?: number;
    limit?: number;
  }) => apiFetch<PaginatedResponse<KnowledgeArticle>>(`/knowledge${toQueryString(filters ?? {})}`),
  get: (id: string) => apiFetch<KnowledgeArticle>(`/knowledge/${id}`),
  create: (data: {
    title: string;
    category: KnowledgeCategory;
    referenceCode?: string | null;
    effectiveYear?: number | null;
    content: string;
    tags?: string[];
    externalUrl?: string | null;
    isPinned?: boolean;
  }) => apiFetch<KnowledgeArticle>('/knowledge', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<KnowledgeArticle>) =>
    apiFetch<KnowledgeArticle>(`/knowledge/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/knowledge/${id}`, { method: 'DELETE' }),
};

export const optionsApi = {
  list: (group?: OptionGroup) =>
    apiFetch<AppOption[]>(`/options${toQueryString({ group })}`),
  create: (data: { group: OptionGroup; label: string; color?: string }) =>
    apiFetch<AppOption>('/options', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: { label?: string; color?: string; sortOrder?: number }) =>
    apiFetch<AppOption>(`/options/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/options/${id}`, { method: 'DELETE' }),
};

export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    me: () => [...queryKeys.auth.all, 'me'] as const,
    users: () => [...queryKeys.auth.all, 'users'] as const,
  },
  options: {
    all: ['options'] as const,
  },
  dashboard: {
    all: ['dashboard'] as const,
    summary: (filters: { from?: string; to?: string }) =>
      [...queryKeys.dashboard.all, 'summary', filters] as const,
  },
  schools: {
    all: ['schools'] as const,
    options: (segment?: string) =>
      [...queryKeys.schools.all, 'options', segment ?? 'all'] as const,
    list: (filters: { search?: string; segment?: string; page: number; limit: number }) =>
      [...queryKeys.schools.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.schools.all, 'detail', id] as const,
  },
  contacts: {
    all: ['contacts'] as const,
    bySchool: (schoolId: string) => [...queryKeys.contacts.all, 'bySchool', schoolId] as const,
  },
  demands: {
    all: ['demands'] as const,
    list: (filters: Record<string, string | number | boolean | undefined>) =>
      [...queryKeys.demands.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.demands.all, 'detail', id] as const,
  },
  knowledge: {
    all: ['knowledge'] as const,
    list: (filters: {
      category?: string;
      effectiveYear?: string;
      search?: string;
      page: number;
      limit: number;
    }) => [...queryKeys.knowledge.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.knowledge.all, 'detail', id] as const,
  },
};

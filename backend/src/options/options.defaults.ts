export const OPTION_GROUPS = [
  'DEMAND_STATUS',
  'DEMAND_CATEGORY',
  'DEMAND_CHANNEL',
  'REQUESTER_TYPE',
  'CONTACT_ROLE',
  'KNOWLEDGE_CATEGORY',
] as const;

export type OptionGroup = (typeof OPTION_GROUPS)[number];

export interface DefaultOptionSeed {
  group: OptionGroup;
  value: string;
  label: string;
  color: string;
  sortOrder: number;
  isSystem?: boolean;
}

export const DEFAULT_APP_OPTIONS: DefaultOptionSeed[] = [
  // Status das Demandas
  { group: 'DEMAND_STATUS', value: 'OPEN', label: 'Aberta', color: 'sky', sortOrder: 1 },
  { group: 'DEMAND_STATUS', value: 'IN_PROGRESS', label: 'Em andamento', color: 'indigo', sortOrder: 2 },
  { group: 'DEMAND_STATUS', value: 'WAITING_BOSS', label: 'Aguardando chefia', color: 'amber', sortOrder: 3 },
  { group: 'DEMAND_STATUS', value: 'SAC_OPENED', label: 'SAC aberto', color: 'purple', sortOrder: 4 },
  { group: 'DEMAND_STATUS', value: 'WAITING_SCHOOL', label: 'Aguardando escola', color: 'orange', sortOrder: 5 },
  {
    group: 'DEMAND_STATUS',
    value: 'RESOLVED',
    label: 'Resolvida',
    color: 'emerald',
    sortOrder: 999,
    isSystem: true,
  },

  // Categorias das Demandas
  { group: 'DEMAND_CATEGORY', value: 'PASSWORD_RESET', label: 'Reset de Senha / Acesso', color: 'slate', sortOrder: 1 },
  { group: 'DEMAND_CATEGORY', value: 'SYSTEM_ERROR', label: 'Erro no Sistema', color: 'slate', sortOrder: 2 },
  { group: 'DEMAND_CATEGORY', value: 'CALENDAR', label: 'Calendário Escolar', color: 'slate', sortOrder: 3 },
  { group: 'DEMAND_CATEGORY', value: 'WORKLOAD', label: 'Carga Horária / Disciplinas', color: 'slate', sortOrder: 4 },
  { group: 'DEMAND_CATEGORY', value: 'ENROLLMENT', label: 'Matrícula / Turmas', color: 'slate', sortOrder: 5 },
  { group: 'DEMAND_CATEGORY', value: 'OTHER', label: 'Outros', color: 'slate', sortOrder: 6 },

  // Canais de Atendimento
  { group: 'DEMAND_CHANNEL', value: 'WHATSAPP', label: 'WhatsApp', color: 'slate', sortOrder: 1 },
  { group: 'DEMAND_CHANNEL', value: 'IN_PERSON', label: 'Presencial', color: 'slate', sortOrder: 2 },
  { group: 'DEMAND_CHANNEL', value: 'EMAIL', label: 'E-mail', color: 'slate', sortOrder: 3 },
  { group: 'DEMAND_CHANNEL', value: 'PHONE', label: 'Telefone', color: 'slate', sortOrder: 4 },
  { group: 'DEMAND_CHANNEL', value: 'OTHER', label: 'Outro', color: 'slate', sortOrder: 5 },

  // Perfis de Solicitante
  { group: 'REQUESTER_TYPE', value: 'DIRECTOR', label: 'Diretor(a)', color: 'slate', sortOrder: 1 },
  { group: 'REQUESTER_TYPE', value: 'COORDINATOR', label: 'Coordenador(a)', color: 'slate', sortOrder: 2 },
  { group: 'REQUESTER_TYPE', value: 'TEACHER', label: 'Professor(a)', color: 'slate', sortOrder: 3 },
  { group: 'REQUESTER_TYPE', value: 'ADMIN_ASSISTANT', label: 'Aux. Administrativo', color: 'slate', sortOrder: 4 },
  { group: 'REQUESTER_TYPE', value: 'PARENT_GUARDIAN', label: 'Mãe / Pai / Responsável', color: 'slate', sortOrder: 5 },
  { group: 'REQUESTER_TYPE', value: 'OTHER', label: 'Outro', color: 'slate', sortOrder: 6 },

  // Cargos de Funcionários nas Escolas
  { group: 'CONTACT_ROLE', value: 'DIRECTOR', label: 'Diretor(a)', color: 'slate', sortOrder: 1 },
  { group: 'CONTACT_ROLE', value: 'COORDINATOR', label: 'Coordenador(a)', color: 'slate', sortOrder: 2 },
  { group: 'CONTACT_ROLE', value: 'TEACHER', label: 'Professor(a)', color: 'slate', sortOrder: 3 },
  { group: 'CONTACT_ROLE', value: 'ADMIN_ASSISTANT', label: 'Aux. Administrativo', color: 'slate', sortOrder: 4 },
  { group: 'CONTACT_ROLE', value: 'OTHER', label: 'Outro', color: 'slate', sortOrder: 5 },

  // Categorias do Meu Guia DIE
  { group: 'KNOWLEDGE_CATEGORY', value: 'AGE_CUTOFF', label: 'Idades por Série / Data de Corte', color: 'slate', sortOrder: 1 },
  { group: 'KNOWLEDGE_CATEGORY', value: 'CALENDAR', label: 'Calendário Escolar & Prazos', color: 'slate', sortOrder: 2 },
  { group: 'KNOWLEDGE_CATEGORY', value: 'WORKLOAD', label: 'Carga Horária & Disciplinas', color: 'slate', sortOrder: 3 },
  { group: 'KNOWLEDGE_CATEGORY', value: 'LAW_ORDINANCE', label: 'Leis & Portarias', color: 'slate', sortOrder: 4 },
  { group: 'KNOWLEDGE_CATEGORY', value: 'SYSTEM_TUTORIAL', label: 'Sistema / Passo a Passo', color: 'slate', sortOrder: 5 },
  { group: 'KNOWLEDGE_CATEGORY', value: 'GENERAL_NOTE', label: 'Anotações Gerais', color: 'slate', sortOrder: 6 },
];

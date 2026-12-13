import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  DemandEntryType,
  DemandPriority,
  Prisma,
  SacStatus,
} from '@prisma/client';
import { buildPaginatedResult, normalizePagination } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDemandDto, CreateDemandEntryDto, UpdateDemandDto } from './dto/demand.dto';

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Aberta',
  IN_PROGRESS: 'Em andamento',
  WAITING_BOSS: 'Aguardando chefia',
  SAC_OPENED: 'SAC aberto',
  WAITING_SCHOOL: 'Aguardando escola',
  RESOLVED: 'Resolvida',
};

const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Baixa',
  MEDIUM: 'Média',
  HIGH: 'Alta',
  URGENT: 'Urgente',
};

const SAC_STATUS_LABELS: Record<string, string> = {
  NONE: 'Sem SAC',
  PENDING: 'Pendente',
  IN_ANALYSIS: 'Pendente',
  RESOLVED: 'Finalizado',
};

const CATEGORY_LABELS: Record<string, string> = {
  PASSWORD_RESET: 'Reset de Senha / Acesso',
  SYSTEM_ERROR: 'Erro no Sistema',
  CALENDAR: 'Calendário Escolar',
  WORKLOAD: 'Carga Horária / Disciplinas',
  ENROLLMENT: 'Matrícula / Turmas',
  OTHER: 'Outros',
};

const CHANNEL_LABELS: Record<string, string> = {
  WHATSAPP: 'WhatsApp',
  IN_PERSON: 'Presencial',
  EMAIL: 'E-mail',
  PHONE: 'Telefone',
  OTHER: 'Outro',
};

const REQUESTER_TYPE_LABELS: Record<string, string> = {
  DIRECTOR: 'Diretor(a)',
  COORDINATOR: 'Coordenador(a)',
  TEACHER: 'Professor(a)',
  ADMIN_ASSISTANT: 'Aux. Administrativo',
  PARENT_GUARDIAN: 'Mãe / Pai / Responsável',
  OTHER: 'Outro',
};

export interface DemandFilters {
  status?: string;
  archived?: string;
  category?: string;
  schoolId?: string;
  priority?: DemandPriority;
  hasSac?: string;
  sacPending?: string;
  sacStatus?: SacStatus;
  search?: string;
  page?: number | string;
  limit?: number | string;
}

@Injectable()
export class DemandsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string, filters: DemandFilters) {
    const baseWhere: Prisma.DemandWhereInput = { userId };

    if (filters.category) baseWhere.category = filters.category;
    if (filters.schoolId) baseWhere.schoolId = filters.schoolId;
    if (filters.priority) baseWhere.priority = filters.priority;
    if (filters.hasSac === 'true') baseWhere.hasSac = true;
    if (filters.hasSac === 'false') baseWhere.hasSac = false;
    if (filters.sacPending === 'true') {
      baseWhere.hasSac = true;
      baseWhere.sacStatus = { in: [SacStatus.PENDING, SacStatus.IN_ANALYSIS] };
    }

    if (filters.search?.trim()) {
      const term = filters.search.trim();
      baseWhere.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { requesterName: { contains: term, mode: 'insensitive' } },
        { sacProtocol: { contains: term, mode: 'insensitive' } },
        { sacEmailSubject: { contains: term, mode: 'insensitive' } },
        { sacNotes: { contains: term, mode: 'insensitive' } },
        { sacResolutionResponse: { contains: term, mode: 'insensitive' } },
        { school: { name: { contains: term, mode: 'insensitive' } } },
      ];
    }

    const where: Prisma.DemandWhereInput = { ...baseWhere };
    if (filters.status) {
      where.status = filters.status;
    } else if (filters.archived === 'true') {
      where.status = 'RESOLVED';
    } else if (filters.archived === 'false') {
      where.status = { not: 'RESOLVED' };
    }

    if (filters.sacStatus) {
      where.sacStatus =
        filters.sacStatus === SacStatus.PENDING
          ? { in: [SacStatus.PENDING, SacStatus.IN_ANALYSIS] }
          : filters.sacStatus;
    }

    const { page, limit, skip } = normalizePagination(filters.page, filters.limit, 15, 100);
    const isSacMode = filters.hasSac === 'true';

    const orderBy: Prisma.DemandOrderByWithRelationInput[] = isSacMode
      ? [{ sacEmailSentAt: { sort: 'desc', nulls: 'last' } }, { contactedAt: 'desc' }]
      : [{ contactedAt: 'desc' }, { createdAt: 'desc' }];

    const sacCountWhere: Prisma.DemandWhereInput = {
      ...baseWhere,
      hasSac: true,
    };

    const [items, total, groupRows] = await Promise.all([
      this.prisma.demand.findMany({
        where,
        select: {
          id: true,
          title: true,
          description: true,
          proposedResolution: true,
          requesterName: true,
          requesterType: true,
          category: true,
          status: true,
          priority: true,
          channel: true,
          contactedAt: true,
          resolvedAt: true,
          hasSac: true,
          sacStatus: true,
          sacEmailSubject: true,
          sacEmailSentAt: true,
          sacNotes: true,
          sacResolvedAt: true,
          sacResolutionResponse: true,
          schoolId: true,
          school: { select: { id: true, name: true } },
          _count: { select: { entries: true } },
          createdAt: true,
          updatedAt: true,
        },
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.demand.count({ where }),
      isSacMode
        ? this.prisma.demand.groupBy({
            by: ['sacStatus'],
            where: sacCountWhere,
            _count: { _all: true },
          })
        : this.prisma.demand.groupBy({
            by: ['status'],
            where: baseWhere,
            _count: { _all: true },
          }),
    ]);

    const result = buildPaginatedResult(items, total, page, limit);

    if (isSacMode) {
      let pending = 0;
      let resolved = 0;
      let sacTotal = 0;
      for (const row of groupRows as Array<{ sacStatus: SacStatus; _count: { _all: number } }>) {
        const count = row._count._all;
        sacTotal += count;
        if (row.sacStatus === SacStatus.RESOLVED) {
          resolved += count;
        } else {
          pending += count;
        }
      }
      return {
        ...result,
        sacCounts: {
          total: sacTotal,
          pending,
          resolved,
        },
      };
    }

    let active = 0;
    let archived = 0;
    for (const row of groupRows as Array<{ status: string; _count: { _all: number } }>) {
      if (row.status === 'RESOLVED') {
        archived += row._count._all;
      } else {
        active += row._count._all;
      }
    }

    return {
      ...result,
      tabCounts: {
        active,
        archived,
      },
    };
  }

  async findOne(userId: string, id: string) {
    const demand = await this.prisma.demand.findFirst({
      where: { id, userId },
      include: {
        school: true,
        contact: true,
        entries: {
          orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
        },
      },
    });

    if (!demand) {
      throw new NotFoundException('Demanda não encontrada.');
    }

    return demand;
  }

  async create(userId: string, dto: CreateDemandDto) {
    const hasSac = dto.hasSac ?? false;
    const sacStatus = hasSac
      ? dto.sacStatus && dto.sacStatus !== SacStatus.NONE
        ? dto.sacStatus
        : SacStatus.PENDING
      : SacStatus.NONE;

    const status = dto.status ?? (hasSac && sacStatus !== SacStatus.RESOLVED ? 'SAC_OPENED' : 'OPEN');
    const whatsappLog = dto.initialWhatsappLog?.trim();

    return this.prisma.demand.create({
      data: {
        userId,
        title: dto.title.trim(),
        description: dto.description.trim(),
        proposedResolution: dto.proposedResolution?.trim() || null,
        requesterName: dto.requesterName.trim(),
        requesterType: dto.requesterType,
        category: dto.category,
        status,
        priority: dto.priority,
        channel: dto.channel,
        contactedAt: dto.contactedAt ? new Date(dto.contactedAt) : new Date(),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        hasSac,
        sacStatus,
        sacEmailSubject: hasSac ? dto.sacEmailSubject?.trim() || null : null,
        sacEmailRecipient: hasSac ? dto.sacEmailRecipient?.trim() || null : null,
        sacEmailSentAt: hasSac && dto.sacEmailSentAt ? new Date(dto.sacEmailSentAt) : null,
        sacProtocol: hasSac ? dto.sacProtocol?.trim() || null : null,
        sacNotes: hasSac ? dto.sacNotes?.trim() || null : null,
        sacResolvedAt:
          hasSac && sacStatus === SacStatus.RESOLVED && dto.sacResolvedAt
            ? new Date(dto.sacResolvedAt)
            : null,
        sacResolutionResponse:
          hasSac && sacStatus === SacStatus.RESOLVED
            ? dto.sacResolutionResponse?.trim() || null
            : null,
        resolvedAt: status === 'RESOLVED' ? new Date() : null,
        schoolId: dto.schoolId || null,
        contactId: dto.contactId || null,
        ...(whatsappLog
          ? {
              entries: {
                create: {
                  type: DemandEntryType.WHATSAPP_LOG,
                  content: whatsappLog,
                  occurredAt: dto.contactedAt ? new Date(dto.contactedAt) : new Date(),
                },
              },
            }
          : {}),
      },
      include: {
        school: { select: { id: true, name: true, neighborhood: true } },
        contact: { select: { id: true, name: true, role: true, whatsapp: true } },
        entries: true,
      },
    });
  }

  async update(userId: string, id: string, dto: UpdateDemandDto) {
    const existing = await this.prisma.demand.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundException('Demanda não encontrada.');
    }

    const isReopening =
      existing.status === 'RESOLVED' && dto.status !== undefined && dto.status !== 'RESOLVED';

    if (existing.status === 'RESOLVED' && !isReopening) {
      throw new BadRequestException(
        'Esta demanda está finalizada e arquivada. Reabra a demanda caso precise fazer alterações.',
      );
    }

    const nextHasSac = dto.hasSac !== undefined ? dto.hasSac : existing.hasSac;
    let nextSacStatus = dto.sacStatus !== undefined ? dto.sacStatus : existing.sacStatus;
    if (nextHasSac && nextSacStatus === SacStatus.NONE) {
      nextSacStatus = SacStatus.PENDING;
    } else if (!nextHasSac) {
      nextSacStatus = SacStatus.NONE;
    }

    const statusChanged = dto.status !== undefined && dto.status !== existing.status;
    let nextResolvedAt = existing.resolvedAt;
    if (statusChanged && dto.status === 'RESOLVED') {
      nextResolvedAt = new Date();
    } else if (statusChanged && dto.status !== 'RESOLVED') {
      nextResolvedAt = null;
    }

    const optionLabels = await this.loadOptionLabelMap(userId);
    const getOptLabel = (group: string, value: string, fallback: Record<string, string>) =>
      optionLabels.get(`${group}:${value}`) ?? fallback[value] ?? value;

    const entriesToCreate: { type: DemandEntryType; content: string }[] = [];

    if (statusChanged && dto.status) {
      const fromLabel = getOptLabel('DEMAND_STATUS', existing.status, STATUS_LABELS);
      const toLabel = getOptLabel('DEMAND_STATUS', dto.status, STATUS_LABELS);
      entriesToCreate.push({
        type: DemandEntryType.STATUS_CHANGE,
        content: `Status alterado de "${fromLabel}" para "${toLabel}".`,
      });
    }

    const generalChanges: string[] = [];
    const sacChanges: string[] = [];

    if (dto.title !== undefined && dto.title.trim() !== existing.title) {
      generalChanges.push(`Título alterado para "${dto.title.trim()}"`);
    }
    if (dto.description !== undefined && dto.description.trim() !== existing.description) {
      generalChanges.push('Descrição do problema atualizada');
    }
    if (
      dto.proposedResolution !== undefined &&
      (dto.proposedResolution?.trim() || null) !== (existing.proposedResolution || null)
    ) {
      const nextRes = dto.proposedResolution?.trim();
      generalChanges.push(
        nextRes ? `Resolução registrada: "${nextRes}"` : 'Resolução aplicada removida',
      );
    }
    if (dto.requesterName !== undefined && dto.requesterName.trim() !== existing.requesterName) {
      generalChanges.push(
        `Solicitante: ${existing.requesterName} → ${dto.requesterName.trim()}`,
      );
    }
    if (dto.requesterType !== undefined && dto.requesterType !== existing.requesterType) {
      generalChanges.push(
        `Perfil: ${getOptLabel('REQUESTER_TYPE', existing.requesterType, REQUESTER_TYPE_LABELS)} → ${getOptLabel('REQUESTER_TYPE', dto.requesterType, REQUESTER_TYPE_LABELS)}`,
      );
    }
    if (dto.category !== undefined && dto.category !== existing.category) {
      generalChanges.push(
        `Categoria: ${getOptLabel('DEMAND_CATEGORY', existing.category, CATEGORY_LABELS)} → ${getOptLabel('DEMAND_CATEGORY', dto.category, CATEGORY_LABELS)}`,
      );
    }
    if (dto.priority !== undefined && dto.priority !== existing.priority) {
      generalChanges.push(
        `Prioridade: ${PRIORITY_LABELS[existing.priority] ?? existing.priority} → ${PRIORITY_LABELS[dto.priority] ?? dto.priority}`,
      );
    }
    if (dto.channel !== undefined && dto.channel !== existing.channel) {
      generalChanges.push(
        `Canal: ${getOptLabel('DEMAND_CHANNEL', existing.channel, CHANNEL_LABELS)} → ${getOptLabel('DEMAND_CHANNEL', dto.channel, CHANNEL_LABELS)}`,
      );
    }
    if (dto.contactedAt !== undefined) {
      const oldDate = this.toDateKey(existing.contactedAt);
      const newDate = this.toDateKey(dto.contactedAt ? new Date(dto.contactedAt) : null);
      if (newDate && oldDate !== newDate) {
        generalChanges.push(
          `Dia do contato: ${this.formatPtDate(oldDate)} → ${this.formatPtDate(newDate)}`,
        );
      }
    }
    if (dto.schoolId !== undefined && (dto.schoolId || null) !== (existing.schoolId || null)) {
      const schoolNameMap = await this.loadSchoolNames([existing.schoolId, dto.schoolId]);
      const oldSchool = existing.schoolId
        ? schoolNameMap.get(existing.schoolId) || 'Escola anterior'
        : 'Geral / Sem escola';
      const newSchool = dto.schoolId
        ? schoolNameMap.get(dto.schoolId) || 'Nova escola'
        : 'Geral / Sem escola';
      generalChanges.push(`Escola: ${oldSchool} → ${newSchool}`);
    }

    // Alterações de SAC
    if (dto.hasSac !== undefined && dto.hasSac !== existing.hasSac) {
      sacChanges.push(dto.hasSac ? 'SAC ativado na demanda' : 'SAC removido da demanda');
    }
    if (nextHasSac && nextSacStatus !== existing.sacStatus) {
      sacChanges.push(
        `Status do SAC: ${SAC_STATUS_LABELS[existing.sacStatus] ?? existing.sacStatus} → ${SAC_STATUS_LABELS[nextSacStatus] ?? nextSacStatus}`,
      );
    }
    if (
      nextHasSac &&
      dto.sacEmailSubject !== undefined &&
      (dto.sacEmailSubject?.trim() || null) !== (existing.sacEmailSubject || null)
    ) {
      sacChanges.push(
        `Assunto do SAC atualizado para "${dto.sacEmailSubject?.trim() || '—'}"`,
      );
    }
    if (nextHasSac && dto.sacEmailSentAt !== undefined) {
      const oldSent = this.toDateKey(existing.sacEmailSentAt);
      const newSent = this.toDateKey(dto.sacEmailSentAt ? new Date(dto.sacEmailSentAt) : null);
      if (oldSent !== newSent) {
        sacChanges.push(
          `Data de envio do SAC: ${this.formatPtDate(oldSent)} → ${this.formatPtDate(newSent)}`,
        );
      }
    }
    if (
      nextHasSac &&
      dto.sacNotes !== undefined &&
      (dto.sacNotes?.trim() || null) !== (existing.sacNotes || null)
    ) {
      sacChanges.push('Observações do SAC atualizadas');
    }
    if (
      nextHasSac &&
      nextSacStatus === SacStatus.RESOLVED &&
      dto.sacResolutionResponse !== undefined &&
      (dto.sacResolutionResponse?.trim() || null) !== (existing.sacResolutionResponse || null)
    ) {
      const resp = dto.sacResolutionResponse?.trim();
      if (resp) sacChanges.push(`Resposta do suporte: "${resp}"`);
    }

    if (generalChanges.length > 0) {
      entriesToCreate.push({
        type: DemandEntryType.NOTE,
        content: `Alterações registradas:\n• ${generalChanges.join('\n• ')}`,
      });
    }
    if (sacChanges.length > 0) {
      entriesToCreate.push({
        type: DemandEntryType.SAC_UPDATE,
        content: `Atualização de SAC:\n• ${sacChanges.join('\n• ')}`,
      });
    }

    return this.prisma.demand.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
        ...(dto.proposedResolution !== undefined
          ? { proposedResolution: dto.proposedResolution?.trim() || null }
          : {}),
        ...(dto.requesterName !== undefined ? { requesterName: dto.requesterName.trim() } : {}),
        ...(dto.requesterType !== undefined ? { requesterType: dto.requesterType } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.channel !== undefined ? { channel: dto.channel } : {}),
        ...(dto.contactedAt !== undefined
          ? { contactedAt: dto.contactedAt ? new Date(dto.contactedAt) : existing.contactedAt }
          : {}),
        ...(dto.dueDate !== undefined ? { dueDate: dto.dueDate ? new Date(dto.dueDate) : null } : {}),
        hasSac: nextHasSac,
        sacStatus: nextSacStatus,
        ...(dto.sacEmailSubject !== undefined
          ? { sacEmailSubject: dto.sacEmailSubject?.trim() || null }
          : {}),
        ...(dto.sacEmailRecipient !== undefined
          ? { sacEmailRecipient: dto.sacEmailRecipient?.trim() || null }
          : {}),
        ...(dto.sacEmailSentAt !== undefined
          ? { sacEmailSentAt: dto.sacEmailSentAt ? new Date(dto.sacEmailSentAt) : null }
          : {}),
        ...(dto.sacProtocol !== undefined
          ? { sacProtocol: dto.sacProtocol?.trim() || null }
          : {}),
        ...(dto.sacNotes !== undefined ? { sacNotes: dto.sacNotes?.trim() || null } : {}),
        ...(!nextHasSac || nextSacStatus !== SacStatus.RESOLVED
          ? { sacResolvedAt: null, sacResolutionResponse: null }
          : {
              ...(dto.sacResolvedAt !== undefined
                ? { sacResolvedAt: dto.sacResolvedAt ? new Date(dto.sacResolvedAt) : null }
                : {}),
              ...(dto.sacResolutionResponse !== undefined
                ? { sacResolutionResponse: dto.sacResolutionResponse?.trim() || null }
                : {}),
            }),
        ...(dto.schoolId !== undefined ? { schoolId: dto.schoolId || null } : {}),
        ...(dto.contactId !== undefined ? { contactId: dto.contactId || null } : {}),
        resolvedAt: nextResolvedAt,
        ...(entriesToCreate.length > 0
          ? {
              entries: {
                create: entriesToCreate,
              },
            }
          : {}),
      },
      include: {
        school: true,
        contact: true,
        entries: {
          orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
        },
      },
    });
  }

  async addEntry(userId: string, id: string, dto: CreateDemandEntryDto) {
    const existing = await this.prisma.demand.findFirst({
      where: { id, userId },
      select: { id: true, status: true },
    });

    if (!existing) {
      throw new NotFoundException('Demanda não encontrada.');
    }

    if (existing.status === 'RESOLVED') {
      throw new BadRequestException(
        'Demanda finalizada não permite novos registros no histórico. Reabra a demanda primeiro.',
      );
    }

    return this.prisma.demandEntry.create({
      data: {
        demandId: id,
        type: dto.type,
        content: dto.content.trim(),
        occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : new Date(),
      },
    });
  }

  async remove(userId: string, id: string) {
    const existing = await this.prisma.demand.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Demanda não encontrada.');
    }

    await this.prisma.demand.delete({ where: { id } });
    return { deleted: true };
  }

  private async loadOptionLabelMap(userId: string): Promise<Map<string, string>> {
    const map = new Map<string, string>();
    if (!this.prisma.appOption?.findMany) return map;
    const opts = await this.prisma.appOption.findMany({
      where: { userId },
      select: { group: true, value: true, label: true },
    });
    for (const opt of opts) {
      map.set(`${opt.group}:${opt.value}`, opt.label);
    }
    return map;
  }

  private async loadSchoolNames(ids: (string | null | undefined)[]): Promise<Map<string, string>> {
    const map = new Map<string, string>();
    const validIds = Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
    if (validIds.length === 0 || !this.prisma.school?.findMany) return map;
    const schools = await this.prisma.school.findMany({
      where: { id: { in: validIds } },
      select: { id: true, name: true },
    });
    for (const school of schools) {
      map.set(school.id, school.name);
    }
    return map;
  }

  private toDateKey(date?: Date | null): string | null {
    if (!date || Number.isNaN(date.getTime())) return null;
    return date.toISOString().slice(0, 10);
  }

  private formatPtDate(isoKey: string | null): string {
    if (!isoKey) return '—';
    const [y, m, d] = isoKey.split('-');
    return y && m && d ? `${d}/${m}/${y}` : isoKey;
  }
}

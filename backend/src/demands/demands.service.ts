import { Injectable, NotFoundException } from '@nestjs/common';
import {
  DemandEntryType,
  DemandPriority,
  Prisma,
  SacStatus,
} from '@prisma/client';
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

export interface DemandFilters {
  status?: string;
  category?: string;
  schoolId?: string;
  priority?: DemandPriority;
  hasSac?: string;
  sacStatus?: SacStatus;
  search?: string;
}

@Injectable()
export class DemandsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(userId: string, filters: DemandFilters) {
    const where: Prisma.DemandWhereInput = { userId };

    if (filters.status) where.status = filters.status;
    if (filters.category) where.category = filters.category;
    if (filters.schoolId) where.schoolId = filters.schoolId;
    if (filters.priority) where.priority = filters.priority;
    if (filters.sacStatus) where.sacStatus = filters.sacStatus;
    if (filters.hasSac === 'true') where.hasSac = true;
    if (filters.hasSac === 'false') where.hasSac = false;

    if (filters.search?.trim()) {
      const term = filters.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { requesterName: { contains: term, mode: 'insensitive' } },
        { sacProtocol: { contains: term, mode: 'insensitive' } },
        { sacEmailSubject: { contains: term, mode: 'insensitive' } },
        { school: { name: { contains: term, mode: 'insensitive' } } },
      ];
    }

    return this.prisma.demand.findMany({
      where,
      include: {
        school: { select: { id: true, name: true, neighborhood: true } },
        contact: { select: { id: true, name: true, role: true, whatsapp: true } },
        _count: { select: { entries: true } },
      },
      orderBy: [{ contactedAt: 'desc' }, { updatedAt: 'desc' }],
    });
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

    let fromLabel = STATUS_LABELS[existing.status] ?? existing.status;
    let toLabel = dto.status ? (STATUS_LABELS[dto.status] ?? dto.status) : '';
    if (statusChanged && dto.status && this.prisma.appOption?.findMany) {
      const customOpts = await this.prisma.appOption.findMany({
        where: { userId, group: 'DEMAND_STATUS', value: { in: [existing.status, dto.status] } },
        select: { value: true, label: true },
      });
      for (const opt of customOpts) {
        if (opt.value === existing.status) fromLabel = opt.label;
        if (opt.value === dto.status) toLabel = opt.label;
      }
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
        ...( !nextHasSac || nextSacStatus !== SacStatus.RESOLVED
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
        ...(statusChanged && dto.status
          ? {
              entries: {
                create: {
                  type: DemandEntryType.STATUS_CHANGE,
                  content: `Status alterado de "${fromLabel}" para "${toLabel}".`,
                },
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
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Demanda não encontrada.');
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
}

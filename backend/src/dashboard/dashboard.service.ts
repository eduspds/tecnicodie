import { Injectable } from '@nestjs/common';
import { Prisma, SacStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface DashboardRange {
  from?: string;
  to?: string;
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(userId: string, range?: DashboardRange) {
    const contactedAtFilter = this.buildContactedAtFilter(range);
    const demandScope: Prisma.DemandWhereInput = {
      userId,
      ...(contactedAtFilter ? { contactedAt: contactedAtFilter } : {}),
    };

    const [
      statusGroups,
      pendingSacCount,
      schoolsCount,
      recentActiveDemands,
      waitingBoss,
      pendingSac,
      pinnedArticles,
    ] = await Promise.all([
      this.prisma.demand.groupBy({
        by: ['status'],
        where: demandScope,
        _count: { _all: true },
      }),
      this.prisma.demand.count({
        where: {
          ...demandScope,
          hasSac: true,
          sacStatus: { in: [SacStatus.PENDING, SacStatus.IN_ANALYSIS] },
        },
      }),
      this.prisma.school.count({ where: { isActive: true } }),
      this.prisma.demand.findMany({
        where: {
          ...demandScope,
          status: { not: 'RESOLVED' },
        },
        select: {
          id: true,
          title: true,
          status: true,
          priority: true,
          requesterName: true,
          requesterType: true,
          contactedAt: true,
          hasSac: true,
          sacStatus: true,
          school: { select: { id: true, name: true } },
        },
        orderBy: [{ contactedAt: 'desc' }, { createdAt: 'desc' }],
        take: 8,
      }),
      this.prisma.demand.findMany({
        where: { ...demandScope, status: 'WAITING_BOSS' },
        select: {
          id: true,
          title: true,
          priority: true,
          requesterName: true,
          school: { select: { id: true, name: true } },
        },
        orderBy: [{ updatedAt: 'desc' }],
        take: 6,
      }),
      this.prisma.demand.findMany({
        where: {
          ...demandScope,
          hasSac: true,
          sacStatus: { in: [SacStatus.PENDING, SacStatus.IN_ANALYSIS] },
        },
        select: {
          id: true,
          title: true,
          sacEmailSubject: true,
          sacEmailSentAt: true,
          contactedAt: true,
          hasSac: true,
          sacStatus: true,
          school: { select: { id: true, name: true } },
        },
        orderBy: [{ sacEmailSentAt: { sort: 'desc', nulls: 'last' } }, { updatedAt: 'desc' }],
        take: 6,
      }),
      this.prisma.knowledgeArticle.findMany({
        where: { userId, isPinned: true },
        select: {
          id: true,
          title: true,
          category: true,
          referenceCode: true,
        },
        orderBy: { updatedAt: 'desc' },
        take: 6,
      }),
    ]);

    const countsByStatus: Record<string, number> = {
      OPEN: 0,
      IN_PROGRESS: 0,
      WAITING_BOSS: 0,
      SAC_OPENED: 0,
      WAITING_SCHOOL: 0,
      RESOLVED: 0,
    };

    let activeDemandsCount = 0;
    for (const item of statusGroups) {
      countsByStatus[item.status] = item._count._all;
      if (item.status !== 'RESOLVED') {
        activeDemandsCount += item._count._all;
      }
    }

    return {
      countsByStatus,
      activeDemandsCount,
      pendingSacCount,
      schoolsCount,
      recentActiveDemands,
      waitingBoss,
      pendingSac,
      pinnedArticles,
    };
  }

  private buildContactedAtFilter(range?: DashboardRange): Prisma.DateTimeFilter | undefined {
    const fromStr = range?.from?.trim();
    const toStr = range?.to?.trim();
    const filter: Prisma.DateTimeFilter = {};

    if (fromStr && /^\d{4}-\d{2}-\d{2}$/.test(fromStr)) {
      filter.gte = new Date(`${fromStr}T00:00:00-03:00`);
    }
    if (toStr && /^\d{4}-\d{2}-\d{2}$/.test(toStr)) {
      filter.lte = new Date(`${toStr}T23:59:59.999-03:00`);
    }

    return Object.keys(filter).length > 0 ? filter : undefined;
  }
}

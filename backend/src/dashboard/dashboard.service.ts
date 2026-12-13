import { Injectable } from '@nestjs/common';
import { SacStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(userId: string) {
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
        where: { userId },
        _count: { _all: true },
      }),
      this.prisma.demand.count({
        where: {
          userId,
          hasSac: true,
          sacStatus: { in: [SacStatus.PENDING, SacStatus.IN_ANALYSIS] },
        },
      }),
      this.prisma.school.count({ where: { isActive: true } }),
      this.prisma.demand.findMany({
        where: {
          userId,
          status: { not: 'RESOLVED' },
        },
        include: {
          school: { select: { id: true, name: true } },
        },
        orderBy: [{ contactedAt: 'desc' }, { createdAt: 'desc' }],
        take: 8,
      }),
      this.prisma.demand.findMany({
        where: { userId, status: 'WAITING_BOSS' },
        include: { school: { select: { id: true, name: true } } },
        orderBy: [{ updatedAt: 'desc' }],
        take: 6,
      }),
      this.prisma.demand.findMany({
        where: {
          userId,
          hasSac: true,
          sacStatus: { in: [SacStatus.PENDING, SacStatus.IN_ANALYSIS] },
        },
        include: { school: { select: { id: true, name: true } } },
        orderBy: [{ sacEmailSentAt: { sort: 'desc', nulls: 'last' } }, { updatedAt: 'desc' }],
        take: 6,
      }),
      this.prisma.knowledgeArticle.findMany({
        where: { userId, isPinned: true },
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
}

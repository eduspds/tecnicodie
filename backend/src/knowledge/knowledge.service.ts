import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { buildPaginatedResult, normalizePagination } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { CreateKnowledgeDto, UpdateKnowledgeDto } from './dto/knowledge.dto';

export interface KnowledgeFilters {
  category?: string;
  effectiveYear?: number;
  search?: string;
  pinnedOnly?: boolean;
  page?: number | string;
  limit?: number | string;
}

@Injectable()
export class KnowledgeService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string, filters: KnowledgeFilters) {
    const where: Prisma.KnowledgeArticleWhereInput = { userId };

    if (filters.category) where.category = filters.category;
    if (filters.effectiveYear) where.effectiveYear = filters.effectiveYear;
    if (filters.pinnedOnly) where.isPinned = true;

    if (filters.search?.trim()) {
      const term = filters.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { content: { contains: term, mode: 'insensitive' } },
        { referenceCode: { contains: term, mode: 'insensitive' } },
        { tags: { has: term.toLowerCase() } },
      ];
    }

    const { page, limit, skip } = normalizePagination(filters.page, filters.limit, 10, 50);

    const [items, total] = await Promise.all([
      this.prisma.knowledgeArticle.findMany({
        where,
        select: {
          id: true,
          title: true,
          category: true,
          referenceCode: true,
          effectiveYear: true,
          content: true,
          tags: true,
          externalUrl: true,
          isPinned: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.knowledgeArticle.count({ where }),
    ]);

    return buildPaginatedResult(items, total, page, limit);
  }

  async findOne(userId: string, id: string) {
    const article = await this.prisma.knowledgeArticle.findFirst({
      where: { id, userId },
    });

    if (!article) {
      throw new NotFoundException('Artigo não encontrado.');
    }

    return article;
  }

  create(userId: string, dto: CreateKnowledgeDto) {
    return this.prisma.knowledgeArticle.create({
      data: {
        userId,
        title: dto.title.trim(),
        category: dto.category,
        referenceCode: dto.referenceCode?.trim() || null,
        effectiveYear: dto.effectiveYear ?? null,
        content: dto.content.trim(),
        tags: (dto.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean),
        externalUrl: dto.externalUrl?.trim() || null,
        isPinned: dto.isPinned ?? false,
      },
    });
  }

  async update(userId: string, id: string, dto: UpdateKnowledgeDto) {
    await this.findOne(userId, id);

    return this.prisma.knowledgeArticle.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.referenceCode !== undefined
          ? { referenceCode: dto.referenceCode?.trim() || null }
          : {}),
        ...(dto.effectiveYear !== undefined ? { effectiveYear: dto.effectiveYear } : {}),
        ...(dto.content !== undefined ? { content: dto.content.trim() } : {}),
        ...(dto.tags !== undefined
          ? { tags: dto.tags.map((t) => t.trim().toLowerCase()).filter(Boolean) }
          : {}),
        ...(dto.externalUrl !== undefined
          ? { externalUrl: dto.externalUrl?.trim() || null }
          : {}),
        ...(dto.isPinned !== undefined ? { isPinned: dto.isPinned } : {}),
      },
    });
  }

  async remove(userId: string, id: string) {
    await this.findOne(userId, id);
    await this.prisma.knowledgeArticle.delete({ where: { id } });
    return { deleted: true };
  }
}

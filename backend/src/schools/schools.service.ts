import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { buildPaginatedResult, normalizePagination } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import {
  BulkAssignSchoolSegmentsDto,
  CreateSchoolDto,
  SCHOOL_SEGMENT_CODES,
  SchoolSegmentCode,
  UpdateSchoolDto,
} from './dto/school.dto';

function isValidSegment(segment?: string): segment is SchoolSegmentCode {
  return Boolean(segment && (SCHOOL_SEGMENT_CODES as readonly string[]).includes(segment));
}

@Injectable()
export class SchoolsService {
  constructor(private readonly prisma: PrismaService) {}

  findOptions(segment?: string) {
    const cleanedSegment = segment?.trim();
    return this.prisma.school.findMany({
      where: {
        isActive: true,
        ...(isValidSegment(cleanedSegment) ? { segments: { has: cleanedSegment } } : {}),
      },
      select: {
        id: true,
        name: true,
        inepCode: true,
        segments: true,
      },
      orderBy: [{ name: 'asc' }],
    });
  }

  async findAll(
    search?: string,
    page?: number | string,
    limit?: number | string,
    segment?: string,
  ) {
    const term = search?.trim();
    const cleanedSegment = segment?.trim();

    const where: Prisma.SchoolWhereInput = {};
    if (term) {
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { neighborhood: { contains: term, mode: 'insensitive' } },
        { inepCode: { contains: term, mode: 'insensitive' } },
      ];
    }

    if (cleanedSegment === 'NONE') {
      where.segments = { isEmpty: true };
    } else if (isValidSegment(cleanedSegment)) {
      where.segments = { has: cleanedSegment };
    }

    const { page: currentPage, limit: currentLimit, skip } = normalizePagination(
      page,
      limit,
      12,
      100,
    );

    const [items, total, unassignedCount] = await Promise.all([
      this.prisma.school.findMany({
        where,
        select: {
          id: true,
          name: true,
          inepCode: true,
          phone: true,
          notes: true,
          segments: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: { contacts: true, demands: true },
          },
        },
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
        skip,
        take: currentLimit,
      }),
      this.prisma.school.count({ where }),
      this.prisma.school.count({ where: { isActive: true, segments: { isEmpty: true } } }),
    ]);

    return {
      ...buildPaginatedResult(items, total, currentPage, currentLimit),
      unassignedCount,
    };
  }

  async findOne(id: string) {
    const school = await this.prisma.school.findUnique({
      where: { id },
      include: {
        contacts: {
          orderBy: [{ role: 'asc' }, { name: 'asc' }],
        },
        demands: {
          orderBy: [{ contactedAt: 'desc' }],
          take: 25,
          select: {
            id: true,
            title: true,
            requesterName: true,
            contactedAt: true,
            status: true,
          },
        },
      },
    });

    if (!school) {
      throw new NotFoundException('Escola não encontrada.');
    }

    return school;
  }

  create(dto: CreateSchoolDto) {
    const segments = dto.segments ? Array.from(new Set(dto.segments)) : [];

    return this.prisma.school.create({
      data: {
        name: dto.name.trim(),
        inepCode: dto.inepCode?.trim() || null,
        neighborhood: dto.neighborhood?.trim() || null,
        address: dto.address?.trim() || null,
        phone: dto.phone?.trim() || null,
        email: dto.email?.trim() || null,
        shifts: dto.shifts?.trim() || null,
        notes: dto.notes?.trim() || null,
        segments,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async update(id: string, dto: UpdateSchoolDto) {
    await this.ensureExists(id);
    const segments =
      dto.segments !== undefined ? Array.from(new Set(dto.segments)) : undefined;

    return this.prisma.school.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.inepCode !== undefined ? { inepCode: dto.inepCode?.trim() || null } : {}),
        ...(dto.neighborhood !== undefined
          ? { neighborhood: dto.neighborhood?.trim() || null }
          : {}),
        ...(dto.address !== undefined ? { address: dto.address?.trim() || null } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone?.trim() || null } : {}),
        ...(dto.email !== undefined ? { email: dto.email?.trim() || null } : {}),
        ...(dto.shifts !== undefined ? { shifts: dto.shifts?.trim() || null } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes?.trim() || null } : {}),
        ...(segments !== undefined ? { segments } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  async bulkAssignSegments(dto: BulkAssignSchoolSegmentsDto) {
    const uniqueSegments = Array.from(new Set(dto.segments));

    if (dto.applyToUnassigned) {
      const result = await this.prisma.school.updateMany({
        where: { segments: { isEmpty: true } },
        data: { segments: uniqueSegments },
      });
      return { updatedCount: result.count };
    }

    const schoolIds = Array.from(new Set(dto.schoolIds ?? [])).filter(Boolean);
    if (schoolIds.length === 0) {
      throw new BadRequestException('Selecione ao menos uma escola.');
    }

    if (dto.mode === 'REPLACE') {
      const result = await this.prisma.school.updateMany({
        where: { id: { in: schoolIds } },
        data: { segments: uniqueSegments },
      });
      return { updatedCount: result.count };
    }

    const targets = await this.prisma.school.findMany({
      where: { id: { in: schoolIds } },
      select: { id: true, segments: true },
    });

    await this.prisma.$transaction(
      targets.map((school) =>
        this.prisma.school.update({
          where: { id: school.id },
          data: {
            segments: Array.from(new Set([...school.segments, ...uniqueSegments])),
          },
        }),
      ),
    );

    return { updatedCount: targets.length };
  }

  async remove(id: string) {
    await this.ensureExists(id);
    await this.prisma.school.delete({ where: { id } });
    return { deleted: true };
  }

  private async ensureExists(id: string) {
    const exists = await this.prisma.school.findUnique({ where: { id }, select: { id: true } });
    if (!exists) {
      throw new NotFoundException('Escola não encontrada.');
    }
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { buildPaginatedResult, normalizePagination } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSchoolDto, UpdateSchoolDto } from './dto/school.dto';

@Injectable()
export class SchoolsService {
  constructor(private readonly prisma: PrismaService) {}

  findOptions() {
    return this.prisma.school.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        inepCode: true,
      },
      orderBy: [{ name: 'asc' }],
    });
  }

  async findAll(search?: string, page?: number | string, limit?: number | string) {
    const term = search?.trim();
    const where: Prisma.SchoolWhereInput | undefined = term
      ? {
          OR: [
            { name: { contains: term, mode: 'insensitive' } },
            { neighborhood: { contains: term, mode: 'insensitive' } },
            { inepCode: { contains: term, mode: 'insensitive' } },
          ],
        }
      : undefined;

    const { page: currentPage, limit: currentLimit, skip } = normalizePagination(
      page,
      limit,
      12,
      100,
    );

    const [items, total] = await Promise.all([
      this.prisma.school.findMany({
        where,
        select: {
          id: true,
          name: true,
          inepCode: true,
          phone: true,
          notes: true,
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
    ]);

    return buildPaginatedResult(items, total, currentPage, currentLimit);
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
        isActive: dto.isActive ?? true,
      },
    });
  }

  async update(id: string, dto: UpdateSchoolDto) {
    await this.ensureExists(id);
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
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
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

import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateContactDto, UpdateContactDto } from './dto/contact.dto';

@Injectable()
export class ContactsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(filters: { schoolId?: string; role?: string; search?: string }) {
    const where: Prisma.ContactWhereInput = {};
    if (filters.schoolId) where.schoolId = filters.schoolId;
    if (filters.role) where.role = filters.role;
    if (filters.search?.trim()) {
      const term = filters.search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { whatsapp: { contains: term, mode: 'insensitive' } },
        { email: { contains: term, mode: 'insensitive' } },
      ];
    }

    return this.prisma.contact.findMany({
      where,
      include: {
        school: {
          select: { id: true, name: true },
        },
      },
      orderBy: [{ name: 'asc' }],
    });
  }

  create(dto: CreateContactDto) {
    const additionalWhatsapps = (dto.additionalWhatsapps ?? [])
      .map((w) => w.trim())
      .filter(Boolean);

    return this.prisma.contact.create({
      data: {
        name: dto.name.trim(),
        role: dto.role,
        whatsapp: dto.whatsapp?.trim() || null,
        additionalWhatsapps,
        email: dto.email?.trim() || null,
        notes: dto.notes?.trim() || null,
        schoolId: dto.schoolId || null,
      },
      include: {
        school: { select: { id: true, name: true } },
      },
    });
  }

  async update(id: string, dto: UpdateContactDto) {
    await this.ensureExists(id);

    const additionalWhatsapps =
      dto.additionalWhatsapps !== undefined
        ? dto.additionalWhatsapps.map((w) => w.trim()).filter(Boolean)
        : undefined;

    return this.prisma.contact.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.role !== undefined ? { role: dto.role } : {}),
        ...(dto.whatsapp !== undefined ? { whatsapp: dto.whatsapp?.trim() || null } : {}),
        ...(additionalWhatsapps !== undefined ? { additionalWhatsapps } : {}),
        ...(dto.email !== undefined ? { email: dto.email?.trim() || null } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes?.trim() || null } : {}),
        ...(dto.schoolId !== undefined ? { schoolId: dto.schoolId || null } : {}),
      },
      include: {
        school: { select: { id: true, name: true } },
      },
    });
  }

  async remove(id: string) {
    await this.ensureExists(id);
    await this.prisma.contact.delete({ where: { id } });
    return { deleted: true };
  }

  private async ensureExists(id: string) {
    const exists = await this.prisma.contact.findUnique({ where: { id }, select: { id: true } });
    if (!exists) {
      throw new NotFoundException('Contato não encontrado.');
    }
  }
}

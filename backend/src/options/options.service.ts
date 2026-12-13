import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOptionDto, UpdateOptionDto } from './dto/option.dto';
import { DEFAULT_APP_OPTIONS, OptionGroup } from './options.defaults';

@Injectable()
export class OptionsService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureDefaults(userId: string) {
    const existingCount = await this.prisma.appOption.count({ where: { userId } });

    if (existingCount === 0) {
      await this.prisma.appOption.createMany({
        data: DEFAULT_APP_OPTIONS.map((item) => ({
          userId,
          group: item.group,
          value: item.value,
          label: item.label,
          color: item.color,
          sortOrder: item.sortOrder,
          isSystem: item.isSystem ?? false,
        })),
        skipDuplicates: true,
      });
      return;
    }

    // Garante que a opção de sistema RESOLVED exista mesmo se o usuário tiver apagado outras
    await this.prisma.appOption.upsert({
      where: {
        userId_group_value: {
          userId,
          group: 'DEMAND_STATUS',
          value: 'RESOLVED',
        },
      },
      update: { isSystem: true },
      create: {
        userId,
        group: 'DEMAND_STATUS',
        value: 'RESOLVED',
        label: 'Resolvida',
        color: 'emerald',
        sortOrder: 999,
        isSystem: true,
      },
    });
  }

  async findAll(userId: string, group?: OptionGroup) {
    const select = {
      id: true,
      group: true,
      value: true,
      label: true,
      color: true,
      sortOrder: true,
      isSystem: true,
    } as const;

    const queryArgs = {
      where: {
        userId,
        ...(group ? { group } : {}),
      },
      select,
      orderBy: [{ group: 'asc' as const }, { sortOrder: 'asc' as const }, { label: 'asc' as const }],
    };

    const items = await this.prisma.appOption.findMany(queryArgs);
    const needsResolvedOption =
      (!group || group === 'DEMAND_STATUS') &&
      !items.some((item) => item.group === 'DEMAND_STATUS' && item.value === 'RESOLVED');

    if (items.length > 0 && !needsResolvedOption) {
      return items;
    }

    await this.ensureDefaults(userId);
    return this.prisma.appOption.findMany(queryArgs);
  }

  async create(userId: string, dto: CreateOptionDto) {
    await this.ensureDefaults(userId);

    const label = dto.label.trim();
    const baseSlug = this.slugify(label);
    let candidate = `CUSTOM_${baseSlug}`;
    let suffix = 2;

    while (
      await this.prisma.appOption.findUnique({
        where: {
          userId_group_value: { userId, group: dto.group, value: candidate },
        },
        select: { id: true },
      })
    ) {
      candidate = `CUSTOM_${baseSlug}_${suffix}`;
      suffix += 1;
    }

    const groupItems = await this.prisma.appOption.findMany({
      where: { userId, group: dto.group, isSystem: false },
      orderBy: { sortOrder: 'desc' },
      take: 1,
      select: { sortOrder: true },
    });
    const nextOrder = (groupItems[0]?.sortOrder ?? 0) + 1;

    return this.prisma.appOption.create({
      data: {
        userId,
        group: dto.group,
        value: candidate,
        label,
        color: dto.color?.trim() || (dto.group === 'DEMAND_STATUS' ? 'sky' : 'slate'),
        sortOrder: nextOrder,
        isSystem: false,
      },
    });
  }

  async update(userId: string, id: string, dto: UpdateOptionDto) {
    const existing = await this.prisma.appOption.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Opção não encontrada.');
    }

    return this.prisma.appOption.update({
      where: { id },
      data: {
        ...(dto.label !== undefined ? { label: dto.label.trim() } : {}),
        ...(dto.color !== undefined ? { color: dto.color.trim() } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      },
    });
  }

  async remove(userId: string, id: string) {
    const existing = await this.prisma.appOption.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Opção não encontrada.');
    }
    if (existing.isSystem) {
      throw new BadRequestException(
        'Esta opção é reservada pelo sistema para controlar o arquivamento e não pode ser excluída.',
      );
    }

    await this.prisma.appOption.delete({ where: { id } });
    return { deleted: true };
  }

  private slugify(text: string): string {
    const cleaned = text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    return cleaned.slice(0, 40) || 'OPCAO';
  }
}

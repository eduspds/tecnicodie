import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DemandEntryType, DemandPriority, SacStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DemandsService } from './demands.service';

describe('DemandsService', () => {
  let service: DemandsService;
  let prisma: {
    demand: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    demandEntry: {
      create: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      demand: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      demandEntry: {
        create: jest.fn(),
      },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [DemandsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = moduleRef.get(DemandsService);
  });

  it('deve criar demanda com log inicial do WhatsApp e SAC pendente automático', async () => {
    prisma.demand.create.mockResolvedValue({ id: 'dem-1' });

    await service.create('user-1', {
      title: 'Erro ao fechar notas',
      description: 'Botão concluir não salva',
      requesterName: 'Prof. Carla',
      hasSac: true,
      sacEmailSubject: 'Erro 500 diário',
      initialWhatsappLog: 'Mensagem temporária copiada do WhatsApp',
    });

    expect(prisma.demand.create).toHaveBeenCalledTimes(1);
    const callArg = prisma.demand.create.mock.calls[0][0];
    expect(callArg.data.hasSac).toBe(true);
    expect(callArg.data.sacStatus).toBe(SacStatus.PENDING);
    expect(callArg.data.status).toBe('SAC_OPENED');
    expect(callArg.data.entries.create).toMatchObject({
      type: DemandEntryType.WHATSAPP_LOG,
      content: 'Mensagem temporária copiada do WhatsApp',
    });
  });

  it('deve registrar STATUS_CHANGE e definir resolvedAt ao resolver demanda', async () => {
    prisma.demand.findFirst.mockResolvedValue({
      id: 'dem-1',
      userId: 'user-1',
      title: 'Reset de senha',
      description: 'Sem acesso',
      proposedResolution: null,
      requesterName: 'Prof. Carla',
      requesterType: 'TEACHER',
      category: 'PASSWORD_RESET',
      status: 'OPEN',
      priority: DemandPriority.MEDIUM,
      channel: 'WHATSAPP',
      contactedAt: new Date('2026-12-12T12:00:00Z'),
      schoolId: null,
      hasSac: false,
      sacStatus: SacStatus.NONE,
      resolvedAt: null,
    });
    prisma.demand.update.mockResolvedValue({ id: 'dem-1', status: 'RESOLVED' });

    await service.update('user-1', 'dem-1', {
      status: 'RESOLVED',
      proposedResolution: 'Senha resetada com sucesso',
    });

    const updateArg = prisma.demand.update.mock.calls[0][0];
    expect(updateArg.data.status).toBe('RESOLVED');
    expect(updateArg.data.resolvedAt).toBeInstanceOf(Date);
    expect(updateArg.data.entries.create[0].type).toBe(DemandEntryType.STATUS_CHANGE);
    expect(updateArg.data.entries.create[1].type).toBe(DemandEntryType.NOTE);
  });

  it('deve bloquear alteração em demanda já finalizada (RESOLVED)', async () => {
    prisma.demand.findFirst.mockResolvedValue({
      id: 'dem-1',
      userId: 'user-1',
      status: 'RESOLVED',
    });

    await expect(
      service.update('user-1', 'dem-1', { title: 'Tentativa de edição' }),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.demand.update).not.toHaveBeenCalled();
  });

  it('deve permitir reabrir demanda finalizada e limpar resolvedAt', async () => {
    prisma.demand.findFirst.mockResolvedValue({
      id: 'dem-1',
      userId: 'user-1',
      title: 'Erro',
      description: 'Desc',
      proposedResolution: 'Resolvido antes',
      requesterName: 'Ana',
      requesterType: 'DIRECTOR',
      category: 'OTHER',
      status: 'RESOLVED',
      priority: DemandPriority.MEDIUM,
      channel: 'WHATSAPP',
      contactedAt: new Date('2026-12-12T12:00:00Z'),
      schoolId: null,
      hasSac: false,
      sacStatus: SacStatus.NONE,
      resolvedAt: new Date('2026-12-13T12:00:00Z'),
    });
    prisma.demand.update.mockResolvedValue({ id: 'dem-1', status: 'OPEN' });

    await service.update('user-1', 'dem-1', { status: 'OPEN' });

    const updateArg = prisma.demand.update.mock.calls[0][0];
    expect(updateArg.data.status).toBe('OPEN');
    expect(updateArg.data.resolvedAt).toBeNull();
    expect(updateArg.data.entries.create[0].type).toBe(DemandEntryType.STATUS_CHANGE);
  });

  it('deve registrar no histórico alterações feitas fora do campo de status', async () => {
    prisma.demand.findFirst.mockResolvedValue({
      id: 'dem-1',
      userId: 'user-1',
      title: 'Título antigo',
      description: 'Descrição antiga',
      proposedResolution: null,
      requesterName: 'Ana',
      requesterType: 'DIRECTOR',
      category: 'OTHER',
      status: 'OPEN',
      priority: DemandPriority.MEDIUM,
      channel: 'WHATSAPP',
      contactedAt: new Date('2026-12-12T12:00:00Z'),
      schoolId: null,
      hasSac: false,
      sacStatus: SacStatus.NONE,
      resolvedAt: null,
    });
    prisma.demand.update.mockResolvedValue({ id: 'dem-1' });

    await service.update('user-1', 'dem-1', {
      title: 'Título novo',
      priority: DemandPriority.URGENT,
      description: 'Descrição atualizada',
    });

    const updateArg = prisma.demand.update.mock.calls[0][0];
    expect(updateArg.data.entries.create).toHaveLength(1);
    expect(updateArg.data.entries.create[0].type).toBe(DemandEntryType.NOTE);
    expect(updateArg.data.entries.create[0].content).toContain('Título alterado para "Título novo"');
    expect(updateArg.data.entries.create[0].content).toContain('Prioridade: Média → Urgente');
  });

  it('deve lançar NotFoundException se demanda não existir para o usuário', async () => {
    prisma.demand.findFirst.mockResolvedValue(null);

    await expect(service.findOne('user-1', 'inexistente')).rejects.toThrow(NotFoundException);
  });
});

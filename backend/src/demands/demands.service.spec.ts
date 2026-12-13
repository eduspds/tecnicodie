import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DemandEntryType, SacStatus } from '@prisma/client';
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
      status: 'OPEN',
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
    expect(updateArg.data.entries.create.type).toBe(DemandEntryType.STATUS_CHANGE);
  });

  it('deve lançar NotFoundException se demanda não existir para o usuário', async () => {
    prisma.demand.findFirst.mockResolvedValue(null);

    await expect(service.findOne('user-1', 'inexistente')).rejects.toThrow(NotFoundException);
  });
});

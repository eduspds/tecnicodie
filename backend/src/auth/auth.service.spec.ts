import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };
  let jwtService: { sign: jest.Mock };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    jwtService = {
      sign: jest.fn().mockReturnValue('mock-jwt-token'),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  it('deve autenticar usuário válido e retornar accessToken', async () => {
    const passwordHash = await bcrypt.hash('die123456', 4);
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      name: 'Técnico DIE',
      email: 'tecnico@die.local',
      passwordHash,
      role: 'TECHNICIAN',
    });

    const result = await service.login({
      email: 'TECNICO@die.local',
      password: 'die123456',
    });

    expect(result.accessToken).toBe('mock-jwt-token');
    expect(result.user.email).toBe('tecnico@die.local');
    expect(jwtService.sign).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'tecnico@die.local',
      role: 'TECHNICIAN',
    });
  });

  it('deve lançar UnauthorizedException quando a senha estiver incorreta', async () => {
    const passwordHash = await bcrypt.hash('die123456', 4);
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      name: 'Técnico DIE',
      email: 'tecnico@die.local',
      passwordHash,
      role: 'TECHNICIAN',
    });

    await expect(
      service.login({ email: 'tecnico@die.local', password: 'errada' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('deve permitir ADMIN criar nova conta', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce({ id: 'admin-1', role: UserRole.ADMIN })
      .mockResolvedValueOnce(null);
    prisma.user.create.mockResolvedValue({
      id: 'user-2',
      name: 'Colega DIE',
      email: 'colega@seduc.ba.gov.br',
      role: UserRole.TECHNICIAN,
      createdAt: new Date(),
    });

    const created = await service.createUserByAdmin('admin-1', {
      name: 'Colega DIE',
      email: 'COLEGA@seduc.ba.gov.br',
      password: '123456',
    });

    expect(created.email).toBe('colega@seduc.ba.gov.br');
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'colega@seduc.ba.gov.br',
          role: UserRole.TECHNICIAN,
        }),
      }),
    );
  });

  it('deve bloquear criação de conta quando solicitante não for ADMIN', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({ id: 'tech-1', role: UserRole.TECHNICIAN });

    await expect(
      service.createUserByAdmin('tech-1', {
        name: 'Outro',
        email: 'outro@die.local',
        password: '123456',
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('deve lançar ConflictException ao criar usuário com e-mail já cadastrado', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce({ id: 'admin-1', role: UserRole.ADMIN })
      .mockResolvedValueOnce({ id: 'user-1' });

    await expect(
      service.createUserByAdmin('admin-1', {
        name: 'Outro',
        email: 'tecnico@die.local',
        password: '123456',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('deve impedir que ADMIN exclua a própria conta', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({ id: 'admin-1', role: UserRole.ADMIN });

    await expect(service.deleteUser('admin-1', 'admin-1')).rejects.toThrow(BadRequestException);
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it('deve permitir ADMIN atualizar perfil e redefinir senha do usuário', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce({ id: 'admin-1', role: UserRole.ADMIN })
      .mockResolvedValueOnce({ id: 'user-2', email: 'colega@die.local', role: UserRole.TECHNICIAN });
    prisma.user.update.mockResolvedValue({
      id: 'user-2',
      name: 'Colega Atualizado',
      email: 'colega@die.local',
      role: UserRole.ADMIN,
      createdAt: new Date(),
    });

    const updated = await service.updateUserByAdmin('admin-1', 'user-2', {
      name: 'Colega Atualizado',
      role: UserRole.ADMIN,
      password: 'novasenha123',
    });

    expect(updated.role).toBe(UserRole.ADMIN);
    const updateArg = prisma.user.update.mock.calls[0][0];
    expect(updateArg.data.name).toBe('Colega Atualizado');
    expect(updateArg.data.role).toBe(UserRole.ADMIN);
    expect(typeof updateArg.data.passwordHash).toBe('string');
    expect(updateArg.data.passwordHash).not.toBe('novasenha123');
  });

  it('deve atualizar usuário sem alterar senha quando password não é informado', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce({ id: 'admin-1', role: UserRole.ADMIN })
      .mockResolvedValueOnce({ id: 'user-2', email: 'colega@die.local', role: UserRole.ADMIN });
    prisma.user.update.mockResolvedValue({
      id: 'user-2',
      name: 'Colega',
      email: 'colega@die.local',
      role: UserRole.TECHNICIAN,
      createdAt: new Date(),
    });

    await service.updateUserByAdmin('admin-1', 'user-2', {
      role: UserRole.TECHNICIAN,
    });

    const updateArg = prisma.user.update.mock.calls[0][0];
    expect(updateArg.data.role).toBe(UserRole.TECHNICIAN);
    expect(updateArg.data.passwordHash).toBeUndefined();
  });

  it('deve impedir que ADMIN rebaixe seu próprio perfil', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce({ id: 'admin-1', role: UserRole.ADMIN })
      .mockResolvedValueOnce({ id: 'admin-1', email: 'admin@die.local', role: UserRole.ADMIN });

    await expect(
      service.updateUserByAdmin('admin-1', 'admin-1', { role: UserRole.TECHNICIAN }),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('deve lançar ConflictException ao editar e-mail para um já existente', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce({ id: 'admin-1', role: UserRole.ADMIN })
      .mockResolvedValueOnce({ id: 'user-2', email: 'colega@die.local', role: UserRole.TECHNICIAN })
      .mockResolvedValueOnce({ id: 'user-3' });

    await expect(
      service.updateUserByAdmin('admin-1', 'user-2', { email: 'duplicado@die.local' }),
    ).rejects.toThrow(ConflictException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});

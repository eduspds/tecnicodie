import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
  };
  let jwtService: { sign: jest.Mock };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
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

  it('deve lançar ConflictException ao registrar e-mail já cadastrado', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });

    await expect(
      service.register({
        name: 'Outro',
        email: 'tecnico@die.local',
        password: '123456',
      }),
    ).rejects.toThrow(ConflictException);
  });
});

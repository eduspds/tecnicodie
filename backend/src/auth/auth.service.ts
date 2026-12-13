import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, LoginDto, UpdateUserDto } from './dto/auth.dto';

export interface AuthUserPayload {
  id: string;
  name: string;
  email: string;
  role: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    return this.buildAuthResponse(user);
  }

  async createUserByAdmin(requesterUserId: string, dto: CreateUserDto) {
    await this.ensureAdmin(requesterUserId);

    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });

    if (existing) {
      throw new ConflictException('Já existe um usuário cadastrado com este e-mail.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    return this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        email,
        passwordHash,
        role: dto.role ?? UserRole.TECHNICIAN,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
  }

  async listUsers(requesterUserId: string) {
    await this.ensureAdmin(requesterUserId);
    return this.prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        _count: {
          select: { demands: true, knowledgeArticles: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async updateUserByAdmin(requesterUserId: string, targetUserId: string, dto: UpdateUserDto) {
    await this.ensureAdmin(requesterUserId);

    const existing = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, email: true, role: true },
    });

    if (!existing) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    if (requesterUserId === targetUserId && dto.role !== undefined && dto.role !== UserRole.ADMIN) {
      throw new BadRequestException('Você não pode remover seu próprio perfil de administrador.');
    }

    let nextEmail: string | undefined;
    if (dto.email !== undefined) {
      nextEmail = dto.email.trim().toLowerCase();
      if (nextEmail !== existing.email) {
        const conflict = await this.prisma.user.findUnique({
          where: { email: nextEmail },
          select: { id: true },
        });
        if (conflict) {
          throw new ConflictException('Já existe outro usuário cadastrado com este e-mail.');
        }
      }
    }

    const passwordHash =
      dto.password !== undefined ? await bcrypt.hash(dto.password, 10) : undefined;

    return this.prisma.user.update({
      where: { id: targetUserId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(nextEmail !== undefined ? { email: nextEmail } : {}),
        ...(dto.role !== undefined ? { role: dto.role } : {}),
        ...(passwordHash !== undefined ? { passwordHash } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
  }

  async deleteUser(requesterUserId: string, targetUserId: string) {
    await this.ensureAdmin(requesterUserId);

    if (requesterUserId === targetUserId) {
      throw new BadRequestException('Você não pode excluir sua própria conta.');
    }

    const existing = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    await this.prisma.user.delete({ where: { id: targetUserId } });
    return { deleted: true };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado.');
    }

    return user;
  }

  private async ensureAdmin(userId: string) {
    const requester = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });

    if (!requester || requester.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Apenas o administrador pode gerenciar contas de usuários.');
    }
  }

  private buildAuthResponse(user: AuthUserPayload) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}

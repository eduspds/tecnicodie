import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'usuario@seduc.feiradesantana.ba.gov.br' })
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email!: string;

  @ApiProperty({ example: '••••••••' })
  @IsString()
  @MinLength(6, { message: 'A senha deve ter ao menos 6 caracteres.' })
  password!: string;
}

export class RegisterDto {
  @ApiProperty({ example: 'Nome do Técnico' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome.' })
  name!: string;

  @ApiProperty({ example: 'tecnico@seduc.feiradesantana.ba.gov.br' })
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email!: string;

  @ApiProperty({ example: 'minhasenha123' })
  @IsString()
  @MinLength(6, { message: 'A senha deve ter ao menos 6 caracteres.' })
  password!: string;

  @ApiPropertyOptional({ enum: UserRole, default: UserRole.TECHNICIAN })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Perfil de usuário inválido.' })
  role?: UserRole;
}

export class CreateUserDto extends RegisterDto {}

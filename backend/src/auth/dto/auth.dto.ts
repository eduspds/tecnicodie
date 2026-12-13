import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

const emptyToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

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

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Nome Atualizado' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome.' })
  name?: string;

  @ApiPropertyOptional({ example: 'novo.email@seduc.feiradesantana.ba.gov.br' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email?: string;

  @ApiPropertyOptional({ example: 'novasenha123' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MinLength(6, { message: 'A nova senha deve ter ao menos 6 caracteres.' })
  password?: string;

  @ApiPropertyOptional({ enum: UserRole })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Perfil de usuário inválido.' })
  role?: UserRole;
}

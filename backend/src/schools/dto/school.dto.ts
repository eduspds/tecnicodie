import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

const emptyToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

export class CreateSchoolDto {
  @ApiProperty({ example: 'Escola Municipal Padre Vieira' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome da escola.' })
  name!: string;

  @ApiPropertyOptional({ example: '29012345' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,8}$/, {
    message: 'O código INEP deve conter apenas números (até 8 dígitos).',
  })
  inepCode?: string;

  @ApiPropertyOptional({ example: 'Tomba' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  neighborhood?: string;

  @ApiPropertyOptional({ example: 'Rua das Flores, 120' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: '(75) 3614-0000' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @Matches(/^[\d\s()+-]+$/, { message: 'O telefone deve conter apenas números.' })
  phone?: string;

  @ApiPropertyOptional({ example: 'escola@edu.feiradesantana.ba.gov.br' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email?: string;

  @ApiPropertyOptional({ example: 'Matutino e Vespertino' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  shifts?: string;

  @ApiPropertyOptional({ example: 'Atende do 1º ao 5º ano.' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateSchoolDto extends PartialType(CreateSchoolDto) {}

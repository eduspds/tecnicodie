import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export const SCHOOL_SEGMENT_CODES = [
  'EDUCACAO_INFANTIL',
  'ANOS_INICIAIS',
  'ANOS_FINAIS',
  'ZONA_RURAL',
] as const;

export type SchoolSegmentCode = (typeof SCHOOL_SEGMENT_CODES)[number];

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

  @ApiPropertyOptional({ example: ['ANOS_INICIAIS'], type: [String] })
  @IsOptional()
  @IsArray()
  @IsIn(SCHOOL_SEGMENT_CODES, { each: true, message: 'Segmento inválido.' })
  segments?: string[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateSchoolDto extends PartialType(CreateSchoolDto) {}

export class BulkAssignSchoolSegmentsDto {
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  schoolIds?: string[];

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  applyToUnassigned?: boolean;

  @ApiProperty({ example: ['ANOS_INICIAIS'], type: [String] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Selecione ao menos um segmento.' })
  @IsIn(SCHOOL_SEGMENT_CODES, { each: true, message: 'Segmento inválido.' })
  segments!: string[];

  @ApiPropertyOptional({ enum: ['ADD', 'REPLACE'], default: 'ADD' })
  @IsOptional()
  @IsIn(['ADD', 'REPLACE'])
  mode?: 'ADD' | 'REPLACE';
}

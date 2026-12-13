import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateKnowledgeDto {
  @ApiProperty({ example: 'Idades por Série e Data de Corte (31/03)' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o título do conteúdo.' })
  title!: string;

  @ApiProperty({ example: 'GENERAL_NOTE' })
  @IsString()
  @IsNotEmpty({ message: 'Informe a categoria.' })
  category!: string;

  @ApiPropertyOptional({ example: 'Portaria SEDUC nº 12/2026' })
  @IsOptional()
  @IsString()
  referenceCode?: string | null;

  @ApiPropertyOptional({ example: 2026 })
  @IsOptional()
  @IsInt()
  effectiveYear?: number | null;

  @ApiProperty({ example: 'G2: 2 anos completos até 31/03...' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o conteúdo.' })
  content!: string;

  @ApiPropertyOptional({ example: ['idade', '31 de março', 'g2', 'eja'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  externalUrl?: string | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isPinned?: boolean;
}

export class UpdateKnowledgeDto extends PartialType(CreateKnowledgeDto) {}

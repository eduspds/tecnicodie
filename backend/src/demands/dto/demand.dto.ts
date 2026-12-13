import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  DemandEntryType,
  DemandPriority,
  SacStatus,
} from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateDemandDto {
  @ApiProperty({ example: 'Erro ao fechar notas do 4º bimestre' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o título da demanda.' })
  title!: string;

  @ApiProperty({ example: 'Professora não consegue concluir o diário.' })
  @IsString()
  @IsNotEmpty({ message: 'Informe a descrição do problema.' })
  description!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  proposedResolution?: string;

  @ApiProperty({ example: 'Carla Mendes' })
  @IsString()
  @IsNotEmpty({ message: 'Informe quem entrou em contato.' })
  requesterName!: string;

  @ApiPropertyOptional({ example: 'TEACHER' })
  @IsOptional()
  @IsString()
  requesterType?: string;

  @ApiPropertyOptional({ example: 'OTHER' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'OPEN' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ enum: DemandPriority, default: DemandPriority.MEDIUM })
  @IsOptional()
  @IsEnum(DemandPriority)
  priority?: DemandPriority;

  @ApiPropertyOptional({ example: 'WHATSAPP' })
  @IsOptional()
  @IsString()
  channel?: string;

  @ApiPropertyOptional({ example: '2026-12-12T10:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  contactedAt?: string;

  @ApiPropertyOptional({ example: '2026-12-18T23:59:59.000Z' })
  @IsOptional()
  @IsDateString()
  dueDate?: string | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  hasSac?: boolean;

  @ApiPropertyOptional({ enum: SacStatus, default: SacStatus.NONE })
  @IsOptional()
  @IsEnum(SacStatus)
  sacStatus?: SacStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sacEmailSubject?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sacEmailRecipient?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  sacEmailSentAt?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sacProtocol?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sacNotes?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  sacResolvedAt?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sacResolutionResponse?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  schoolId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contactId?: string | null;

  @ApiPropertyOptional({
    description: 'Texto inicial colado do WhatsApp antes que a mensagem temporária suma',
  })
  @IsOptional()
  @IsString()
  initialWhatsappLog?: string;
}

export class UpdateDemandDto extends PartialType(CreateDemandDto) {}

export class CreateDemandEntryDto {
  @ApiProperty({ enum: DemandEntryType, default: DemandEntryType.WHATSAPP_LOG })
  @IsEnum(DemandEntryType)
  type!: DemandEntryType;

  @ApiProperty({ example: 'Professora enviou print confirmando o erro.' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o conteúdo do registro.' })
  content!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  occurredAt?: string;
}

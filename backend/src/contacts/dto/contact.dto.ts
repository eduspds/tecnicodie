import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsEmail, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

const emptyToUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

export class CreateContactDto {
  @ApiProperty({ example: 'Ana Paula Souza' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome do contato.' })
  name!: string;

  @ApiProperty({ example: 'TEACHER' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o cargo.' })
  role!: string;

  @ApiPropertyOptional({ example: '(75) 99999-0001' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @Matches(/^[\d\s()+-]+$/, { message: 'O WhatsApp deve conter apenas números.' })
  whatsapp?: string;

  @ApiPropertyOptional({ example: ['(75) 98888-0002'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Matches(/^[\d\s()+-]+$/, {
    each: true,
    message: 'Os números de WhatsApp adicionais devem conter apenas números.',
  })
  additionalWhatsapps?: string[];

  @ApiPropertyOptional({ example: 'ana.direcao@edu.feiradesantana.ba.gov.br' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email?: string;

  @ApiPropertyOptional({ example: 'Atende turno matutino.' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  schoolId?: string;
}

export class UpdateContactDto extends PartialType(CreateContactDto) {}

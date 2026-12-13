import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateContactDto {
  @ApiProperty({ example: 'Ana Paula Souza' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome do contato.' })
  name!: string;

  @ApiProperty({ example: 'TEACHER' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o cargo.' })
  role!: string;

  @ApiPropertyOptional({ example: '75999990001' })
  @IsOptional()
  @IsString()
  whatsapp?: string;

  @ApiPropertyOptional({ example: 'ana.direcao@edu.feiradesantana.ba.gov.br' })
  @IsOptional()
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email?: string;

  @ApiPropertyOptional({ example: 'Atende turno matutino.' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  schoolId?: string;
}

export class UpdateContactDto extends PartialType(CreateContactDto) {}

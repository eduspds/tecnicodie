import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSchoolDto {
  @ApiProperty({ example: 'Escola Municipal Padre Vieira' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome da escola.' })
  name!: string;

  @ApiPropertyOptional({ example: '29012345' })
  @IsOptional()
  @IsString()
  inepCode?: string;

  @ApiPropertyOptional({ example: 'Tomba' })
  @IsOptional()
  @IsString()
  neighborhood?: string;

  @ApiPropertyOptional({ example: 'Rua das Flores, 120' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: '(75) 3614-0000' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'escola@edu.feiradesantana.ba.gov.br' })
  @IsOptional()
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email?: string;

  @ApiPropertyOptional({ example: 'Matutino e Vespertino' })
  @IsOptional()
  @IsString()
  shifts?: string;

  @ApiPropertyOptional({ example: 'Atende do 1º ao 5º ano.' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateSchoolDto extends PartialType(CreateSchoolDto) {}

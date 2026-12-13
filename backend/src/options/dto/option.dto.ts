import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { OPTION_GROUPS, OptionGroup } from '../options.defaults';

export class CreateOptionDto {
  @ApiProperty({ enum: OPTION_GROUPS })
  @IsIn(OPTION_GROUPS, { message: 'Grupo de configuração inválido.' })
  group!: OptionGroup;

  @ApiProperty({ example: 'Aguardando TI' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome da opção.' })
  label!: string;

  @ApiPropertyOptional({ example: 'amber', default: 'slate' })
  @IsOptional()
  @IsString()
  color?: string;
}

export class UpdateOptionDto {
  @ApiPropertyOptional({ example: 'Aguardando retorno da TI' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome da opção.' })
  label?: string;

  @ApiPropertyOptional({ example: 'purple' })
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional({ example: 4 })
  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

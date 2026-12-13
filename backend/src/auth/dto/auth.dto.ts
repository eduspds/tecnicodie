import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'tecnico@die.local' })
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email!: string;

  @ApiProperty({ example: 'die123456' })
  @IsString()
  @MinLength(6, { message: 'A senha deve ter ao menos 6 caracteres.' })
  password!: string;
}

export class RegisterDto {
  @ApiProperty({ example: 'Eduardo Técnico' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome.' })
  name!: string;

  @ApiProperty({ example: 'eduardo@die.local' })
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email!: string;

  @ApiProperty({ example: 'minhasenha123' })
  @IsString()
  @MinLength(6, { message: 'A senha deve ter ao menos 6 caracteres.' })
  password!: string;
}

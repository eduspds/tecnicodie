import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { CurrentUser, RequestUser } from './current-user.decorator';
import { CreateUserDto, LoginDto, UpdateUserDto } from './dto/auth.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@ApiTags('Autenticação')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Realizar login e obter token JWT' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('register')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cadastrar novo usuário (somente administrador)' })
  register(@CurrentUser() user: RequestUser, @Body() dto: CreateUserDto) {
    return this.authService.createUserByAdmin(user.userId, dto);
  }

  @Get('users')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar contas cadastradas (somente administrador)' })
  listUsers(@CurrentUser() user: RequestUser) {
    return this.authService.listUsers(user.userId);
  }

  @Post('users')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar nova conta de técnico (somente administrador)' })
  createUser(@CurrentUser() user: RequestUser, @Body() dto: CreateUserDto) {
    return this.authService.createUserByAdmin(user.userId, dto);
  }

  @Patch('users/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar dados, senha ou perfil de usuário (somente administrador)' })
  updateUser(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.authService.updateUserByAdmin(user.userId, id, dto);
  }

  @Delete('users/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Excluir conta de usuário (somente administrador)' })
  deleteUser(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.authService.deleteUser(user.userId, id);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obter perfil do usuário autenticado' })
  me(@CurrentUser() user: RequestUser) {
    return this.authService.getProfile(user.userId);
  }
}

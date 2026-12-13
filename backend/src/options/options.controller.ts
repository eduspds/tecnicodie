import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser, RequestUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateOptionDto, UpdateOptionDto } from './dto/option.dto';
import { OPTION_GROUPS, OptionGroup } from './options.defaults';
import { OptionsService } from './options.service';

@ApiTags('Configurações (Opções Dinâmicas)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('options')
export class OptionsController {
  constructor(private readonly optionsService: OptionsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar opções configuráveis do usuário' })
  @ApiQuery({ name: 'group', enum: OPTION_GROUPS, required: false })
  findAll(@CurrentUser() user: RequestUser, @Query('group') group?: OptionGroup) {
    return this.optionsService.findAll(user.userId, group);
  }

  @Post()
  @ApiOperation({ summary: 'Adicionar nova opção em um grupo' })
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateOptionDto) {
    return this.optionsService.create(user.userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Editar opção existente' })
  update(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateOptionDto,
  ) {
    return this.optionsService.update(user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Excluir opção personalizada' })
  remove(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.optionsService.remove(user.userId, id);
  }
}

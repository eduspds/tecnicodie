import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { DemandPriority, SacStatus } from '@prisma/client';
import { CurrentUser, RequestUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DemandsService } from './demands.service';
import { CreateDemandDto, CreateDemandEntryDto, UpdateDemandDto } from './dto/demand.dto';

@ApiTags('Demandas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('demands')
export class DemandsController {
  constructor(private readonly demandsService: DemandsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar demandas com filtros e paginação' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'archived', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'priority', enum: DemandPriority, required: false })
  @ApiQuery({ name: 'schoolId', required: false })
  @ApiQuery({ name: 'hasSac', required: false })
  @ApiQuery({ name: 'sacPending', required: false })
  @ApiQuery({ name: 'sacStatus', enum: SacStatus, required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  findAll(
    @CurrentUser() user: RequestUser,
    @Query('status') status?: string,
    @Query('archived') archived?: string,
    @Query('category') category?: string,
    @Query('priority') priority?: DemandPriority,
    @Query('schoolId') schoolId?: string,
    @Query('hasSac') hasSac?: string,
    @Query('sacPending') sacPending?: string,
    @Query('sacStatus') sacStatus?: SacStatus,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.demandsService.findAll(user.userId, {
      status,
      archived,
      category,
      priority,
      schoolId,
      hasSac,
      sacPending,
      sacStatus,
      search,
      page,
      limit,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhes e timeline da demanda' })
  findOne(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.demandsService.findOne(user.userId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Criar nova demanda (com log inicial opcional do WhatsApp)' })
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateDemandDto) {
    return this.demandsService.create(user.userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar demanda, status, resolução ou dados de SAC' })
  update(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateDemandDto,
  ) {
    return this.demandsService.update(user.userId, id, dto);
  }

  @Post(':id/entries')
  @ApiOperation({ summary: 'Adicionar registro na timeline da demanda' })
  addEntry(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: CreateDemandEntryDto,
  ) {
    return this.demandsService.addEntry(user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Excluir demanda' })
  remove(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.demandsService.remove(user.userId, id);
  }
}

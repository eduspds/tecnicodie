import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  BulkAssignSchoolSegmentsDto,
  CreateSchoolDto,
  UpdateSchoolDto,
} from './dto/school.dto';
import { SchoolsService } from './schools.service';

@ApiTags('Escolas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('schools')
export class SchoolsController {
  constructor(private readonly schoolsService: SchoolsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar escolas com filtro de segmento e paginação' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'segment', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  findAll(
    @Query('search') search?: string,
    @Query('segment') segment?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.schoolsService.findAll(search, page, limit, segment);
  }

  @Get('options')
  @ApiOperation({ summary: 'Listar opções enxutas de escolas para seletores' })
  @ApiQuery({ name: 'segment', required: false })
  findOptions(@Query('segment') segment?: string) {
    return this.schoolsService.findOptions(segment);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter ficha da escola com contatos e demandas' })
  findOne(@Param('id') id: string) {
    return this.schoolsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Cadastrar nova escola' })
  create(@Body() dto: CreateSchoolDto) {
    return this.schoolsService.create(dto);
  }

  @Patch('bulk-segments')
  @ApiOperation({ summary: 'Atribuir segmentos em lote para múltiplas escolas' })
  bulkAssignSegments(@Body() dto: BulkAssignSchoolSegmentsDto) {
    return this.schoolsService.bulkAssignSegments(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar escola' })
  update(@Param('id') id: string, @Body() dto: UpdateSchoolDto) {
    return this.schoolsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remover escola' })
  remove(@Param('id') id: string) {
    return this.schoolsService.remove(id);
  }
}

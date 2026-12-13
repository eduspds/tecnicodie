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
import { CurrentUser, RequestUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateKnowledgeDto, UpdateKnowledgeDto } from './dto/knowledge.dto';
import { KnowledgeService } from './knowledge.service';

@ApiTags('Meu Guia DIE (Conhecimento)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('knowledge')
export class KnowledgeController {
  constructor(private readonly knowledgeService: KnowledgeService) {}

  @Get()
  @ApiOperation({ summary: 'Listar conteúdos e regras do Meu Guia DIE com paginação' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'effectiveYear', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'pinnedOnly', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  findAll(
    @CurrentUser() user: RequestUser,
    @Query('category') category?: string,
    @Query('effectiveYear') effectiveYear?: string,
    @Query('search') search?: string,
    @Query('pinnedOnly') pinnedOnly?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const cleanedYear = effectiveYear?.trim();
    const parsedYear = cleanedYear ? Number(cleanedYear) : undefined;
    const validYear =
      parsedYear !== undefined && Number.isInteger(parsedYear) && parsedYear > 0
        ? parsedYear
        : undefined;

    return this.knowledgeService.findAll(user.userId, {
      category,
      effectiveYear: validYear,
      search,
      pinnedOnly: pinnedOnly === 'true',
      page,
      limit,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhe de artigo/regra' })
  findOne(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.knowledgeService.findOne(user.userId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Criar conteúdo na base de conhecimento' })
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateKnowledgeDto) {
    return this.knowledgeService.create(user.userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar conteúdo na base de conhecimento' })
  update(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateKnowledgeDto,
  ) {
    return this.knowledgeService.update(user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Excluir conteúdo da base de conhecimento' })
  remove(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.knowledgeService.remove(user.userId, id);
  }
}

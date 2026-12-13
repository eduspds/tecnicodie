import {
  DemandEntryType,
  DemandPriority,
  PrismaClient,
  SacStatus,
  UserRole,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('die123456', 10);

  const user = await prisma.user.upsert({
    where: { email: 'tecnico@die.local' },
    update: {},
    create: {
      name: 'Técnico DIE - Anos Iniciais',
      email: 'tecnico@die.local',
      passwordHash,
      role: UserRole.TECHNICIAN,
    },
  });

  const existingSchools = await prisma.school.count();
  if (existingSchools > 0) {
    console.log('Seed ignorado: escolas já existem no banco.');
    return;
  }

  const escolaCentro = await prisma.school.create({
    data: {
      name: 'Escola Municipal Modelo Anos Iniciais (Exemplo)',
      inepCode: '29000001',
      neighborhood: 'Centro',
      address: 'Rua Exemplo, 100 - Centro, Feira de Santana - BA',
      phone: '(75) 3600-0001',
      email: 'escola.modelo@edu.feiradesantana.ba.gov.br',
      shifts: 'Matutino e Vespertino',
      notes: 'Atende do 1º ao 5º ano. Escola exemplo criada pelo seed.',
    },
  });

  const escolaMariaQuiteria = await prisma.school.create({
    data: {
      name: 'Escola Municipal Distrito Maria Quitéria (Exemplo)',
      inepCode: '29000002',
      neighborhood: 'Maria Quitéria (Distrito)',
      address: 'Praça da Matriz, s/n - Maria Quitéria, Feira de Santana - BA',
      phone: '(75) 3600-0002',
      email: 'escola.mq@edu.feiradesantana.ba.gov.br',
      shifts: 'Matutino e Vespertino',
      notes: 'Escola da zona rural / distrito - Anos Iniciais.',
    },
  });

  const diretoraAna = await prisma.contact.create({
    data: {
      name: 'Ana Paula Souza',
      role: 'DIRECTOR',
      whatsapp: '75999990001',
      email: 'ana.direcao@edu.feiradesantana.ba.gov.br',
      schoolId: escolaCentro.id,
      notes: 'Diretora geral - contato preferencial via WhatsApp.',
    },
  });

  const profCarla = await prisma.contact.create({
    data: {
      name: 'Carla Mendes',
      role: 'TEACHER',
      whatsapp: '75999990002',
      schoolId: escolaCentro.id,
      notes: 'Professora regente do 3º ano B.',
    },
  });

  await prisma.contact.create({
    data: {
      name: 'Marcos Vinícius Lima',
      role: 'COORDINATOR',
      whatsapp: '75999990003',
      schoolId: escolaMariaQuiteria.id,
      notes: 'Coordenador pedagógico dos Anos Iniciais.',
    },
  });

  const now = new Date();
  const inThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  await prisma.demand.create({
    data: {
      title: 'Erro ao salvar notas do 4º bimestre no sistema',
      description:
        'A professora não consegue finalizar o fechamento do ano letivo porque o botão "Concluir Diário" retorna erro 500 na turma do 3º ano B.',
      proposedResolution:
        'Verificado que não é problema de perfil nem de senha. Orientada a escola a aguardar retorno do SAC enquanto acompanhamos o prazo do fechamento.',
      requesterName: profCarla.name,
      requesterType: 'TEACHER',
      category: 'SYSTEM_ERROR',
      status: 'SAC_OPENED',
      priority: DemandPriority.URGENT,
      channel: 'WHATSAPP',
      contactedAt: now,
      dueDate: inThreeDays,
      hasSac: true,
      sacStatus: SacStatus.PENDING,
      sacEmailSubject: '[SEDUC-DIE] Erro 500 ao fechar diário 3º ano B - Esc. Modelo',
      sacEmailRecipient: 'suporte@empresa-sistema.com.br',
      sacEmailSentAt: now,
      sacProtocol: 'SAC-2026-0412',
      sacNotes: 'Enviado print do erro e código INEP da escola. Aguardando correção.',
      schoolId: escolaCentro.id,
      contactId: profCarla.id,
      userId: user.id,
      entries: {
        create: [
          {
            type: DemandEntryType.WHATSAPP_LOG,
            content:
              '[Mensagem copiada do WhatsApp] "Bom dia técnico! Estou tentando fechar as notas do 3º ano B mas o sistema dá erro e não salva, e o prazo é dia 18/12!"',
            occurredAt: now,
          },
          {
            type: DemandEntryType.SAC_UPDATE,
            content: 'E-mail enviado para o suporte com print da tela e dados da turma.',
            occurredAt: now,
          },
        ],
      },
    },
  });

  await prisma.demand.create({
    data: {
      title: 'Reset de senha de acesso ao sistema acadêmico',
      description: 'Professora sem acesso após troca de aparelho e esquecimento de senha.',
      proposedResolution:
        'Realizado reset de senha padrão no painel administrativo e enviado passo a passo de primeiro acesso.',
      requesterName: diretoraAna.name,
      requesterType: 'DIRECTOR',
      category: 'PASSWORD_RESET',
      status: 'RESOLVED',
      priority: DemandPriority.MEDIUM,
      channel: 'WHATSAPP',
      contactedAt: yesterday,
      resolvedAt: yesterday,
      hasSac: false,
      sacStatus: SacStatus.NONE,
      schoolId: escolaCentro.id,
      contactId: diretoraAna.id,
      userId: user.id,
      entries: {
        create: [
          {
            type: DemandEntryType.NOTE,
            content: 'Diretora confirmou que a professora já conseguiu acessar.',
            occurredAt: yesterday,
          },
        ],
      },
    },
  });

  await prisma.demand.create({
    data: {
      title: 'Atendimento presencial: mãe solicitando transferência/enturmação',
      description:
        'Mãe de aluno compareceu pessoalmente à DIE relatando dúvida sobre vaga e faixa etária para matrícula nos Anos Iniciais.',
      proposedResolution:
        'Conferida regra da data de corte (31/03) e encaminhada dúvida específica de vaga excepcional para validação da chefia.',
      requesterName: 'Maria das Graças (Mãe de aluno)',
      requesterType: 'PARENT_GUARDIAN',
      category: 'ENROLLMENT',
      status: 'WAITING_BOSS',
      priority: DemandPriority.HIGH,
      channel: 'IN_PERSON',
      contactedAt: now,
      dueDate: inThreeDays,
      hasSac: false,
      sacStatus: SacStatus.NONE,
      schoolId: escolaMariaQuiteria.id,
      userId: user.id,
      entries: {
        create: [
          {
            type: DemandEntryType.BOSS_VALIDATION,
            content: 'Aguardando parecer da chefia da DIE para retorno à família e à escola.',
            occurredAt: now,
          },
        ],
      },
    },
  });

  await prisma.knowledgeArticle.createMany({
    data: [
      {
        title: 'Idades por Série e Data de Corte (31 de Março)',
        category: 'AGE_CUTOFF',
        referenceCode: 'Resolução CNE/CEB nº 2/2018 e Diretrizes Municipais',
        effectiveYear: 2026,
        tags: ['idade', 'data de corte', '31 de março', 'g2', 'eja', 'anos iniciais'],
        isPinned: true,
        userId: user.id,
        content: [
          'Regra geral da data de corte: a criança/estudante deve completar a idade mínima exigida até **31 de março** do ano letivo.',
          '',
          '### Educação Infantil',
          '- **G2 (Grupo 2):** 2 anos completos até 31/03',
          '- **G3 (Grupo 3):** 3 anos completos até 31/03',
          '- **G4 (Pré-escola I):** 4 anos completos até 31/03',
          '- **G5 (Pré-escola II):** 5 anos completos até 31/03',
          '',
          '### Ensino Fundamental — Anos Iniciais (1º ao 5º ano)',
          '- **1º Ano:** 6 anos completos até 31/03',
          '- **2º ao 5º Ano:** progressão conforme histórico escolar / avaliação',
          '',
          '### Educação de Jovens e Adultos (EJA)',
          '- **EJA Fundamental:** 15 anos completos até 31/03',
          '',
          '> Edite este card para adicionar exceções, portarias locais da SEDUC Feira de Santana ou observações sobre remanejamento.',
        ].join('\n'),
      },
      {
        title: 'Checklist para Abertura de SAC (Suporte do Sistema)',
        category: 'SYSTEM_TUTORIAL',
        referenceCode: 'Fluxo Interno DIE',
        effectiveYear: 2026,
        tags: ['sac', 'email', 'erro', 'sistema', 'checklist'],
        isPinned: true,
        userId: user.id,
        content: [
          'Antes de enviar e-mail de SAC para a empresa responsável pelo sistema, reúna sempre:',
          '',
          '1. **Nome completo da escola** e **código INEP**.',
          '2. **Turma / Série / Turno** afetados.',
          '3. **Nome do usuário/professor** que sofreu o erro (sem dados sensíveis de alunos).',
          '4. **Print completo da tela** mostrando a mensagem de erro e a URL.',
          '5. **Data limite** (se impacta fechamento do ano letivo ou calendário).',
          '',
          'Registre o assunto do e-mail, destinatário e data de envio na própria demanda aqui no DIE Hub para acompanhar se está Pendente ou Finalizado.',
        ].join('\n'),
      },
    ],
  });

  console.log('Seed executado com sucesso!');
}

main()
  .catch((err) => {
    console.error('Erro ao executar seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { ContactsModule } from './contacts/contacts.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { DemandsModule } from './demands/demands.module';
import { KnowledgeModule } from './knowledge/knowledge.module';
import { OptionsModule } from './options/options.module';
import { PrismaModule } from './prisma/prisma.module';
import { SchoolsModule } from './schools/schools.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    OptionsModule,
    SchoolsModule,
    ContactsModule,
    DemandsModule,
    KnowledgeModule,
    DashboardModule,
  ],
})
export class AppModule {}

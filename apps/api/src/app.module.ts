import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AlertasModule } from './alertas/alertas.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuditoriaFinanceiraModule } from './auditoria-financeira/auditoria-financeira.module';
import { AuthModule } from './auth/auth.module';
import { ClientesModule } from './clientes/clientes.module';
import { FuncionariosModule } from './funcionarios/funcionarios.module';
import { MotivosPausaModule } from './motivos-pausa/motivos-pausa.module';
import { OficinasModule } from './oficinas/oficinas.module';
import { OrdensServicoModule } from './ordens-servico/ordens-servico.module';
import { OsMensagensModule } from './os-mensagens/os-mensagens.module';
import { OsPecasModule } from './os-pecas/os-pecas.module';
import { OsServicosModule } from './os-servicos/os-servicos.module';
import { PainelModule } from './painel/painel.module';
import { PecasModule } from './pecas/pecas.module';
import { PrismaModule } from './prisma/prisma.module';
import { TranscricaoModule } from './transcricao/transcricao.module';
import { UsersModule } from './users/users.module';
import { VeiculosModule } from './veiculos/veiculos.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    PrismaModule,
    UsersModule,
    OficinasModule,
    AuthModule,
    ClientesModule,
    VeiculosModule,
    OrdensServicoModule,
    OsServicosModule,
    MotivosPausaModule,
    OsPecasModule,
    OsMensagensModule,
    PecasModule,
    FuncionariosModule,
    PainelModule,
    TranscricaoModule,
    AlertasModule,
    AuditoriaFinanceiraModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

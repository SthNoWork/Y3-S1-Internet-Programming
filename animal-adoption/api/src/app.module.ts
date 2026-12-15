import { Module } from '@nestjs/common';
import { AccountsModule } from './accounts/accounts.module.js';
import { AnimalsModule } from './animals/animals.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SpeciesModule } from './species/species.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    AccountsModule,
    AnimalsModule,
    CategoriesModule,
    SpeciesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

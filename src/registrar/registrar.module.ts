import { Module } from '@nestjs/common';
import { RegistrarController } from './registrar.controller';
import { RegistrarService } from './registrar.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [RegistrarController],
  providers: [RegistrarService, PrismaService],
})
export class RegistrarModule {}

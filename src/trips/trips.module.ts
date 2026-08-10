import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TripsService } from './trips.service';
import { TripsController } from './trips.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [HttpModule, PrismaModule],
  controllers: [TripsController],
  providers: [TripsService],
})
export class TripsModule {}

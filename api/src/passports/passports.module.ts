import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Passport } from './passports.entity';
import { Employee } from '../employees/employees.entity';
import { PassportsController } from './passports.controller';
import { PassportsService } from './passports.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Passport,
      Employee,
    ]),
  ],
  controllers: [PassportsController],
  providers: [PassportsService],
})
export class PassportsModule {}
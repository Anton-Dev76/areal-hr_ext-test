import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';
import { Employee } from './employees.entity';
import { Passport } from '../passports/passports.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Employee,
      Passport,
    ]),
  ],
  controllers: [EmployeesController],
  providers: [EmployeesService],
  exports: [TypeOrmModule],
})
export class EmployeesModule {}
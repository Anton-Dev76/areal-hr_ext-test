import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  IsNull,
  QueryFailedError,
} from 'typeorm';

import { Passport } from './passports.entity';
import { Employee } from '../employees/employees.entity';
import { CreatePassportDto } from './dto/create-passport.dto';
import { UpdatePassportDto } from './dto/update-passport.dto';

@Injectable()
export class PassportsService {
  constructor(
    @InjectRepository(Passport)
    private readonly repo: Repository<Passport>,

    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
  ) {}

  private async findEmployee(id: string) {
    const employee = await this.employeeRepo.findOne({
      where: {
        id,
        deletedAt: IsNull(),
      },
    });

    if (!employee) {
      throw new NotFoundException('Сотрудник не найден');
    }

    return employee;
  }

  private validateIssuedAt(
    issuedAt: string,
    birthDate: string,
  ) {
    const today = new Date().toISOString().slice(0, 10);

    if (issuedAt > today) {
      throw new BadRequestException(
        'Дата выдачи паспорта не может быть в будущем',
      );
    }

    if (issuedAt < birthDate) {
      throw new BadRequestException(
        'Дата выдачи паспорта не может быть раньше даты рождения',
      );
    }
  }

  async findByEmployee(employeeId: string) {
    await this.findEmployee(employeeId);

    const passport = await this.repo.findOne({
      where: { employeeId },
    });

    if (!passport) {
      throw new NotFoundException('Паспорт не найден');
    }

    return passport;
  }

  async create(data: CreatePassportDto) {
    const employee = await this.findEmployee(data.employeeId);

    const existing = await this.repo.findOne({
      where: {
        employeeId: data.employeeId,
      },
    });

    if (existing) {
      throw new ConflictException(
        'У сотрудника уже есть паспорт',
      );
    }

    this.validateIssuedAt(
      data.issuedAt,
      employee.birthDate,
    );

    const passport = this.repo.create(data);

    try {
      return await this.repo.save(passport);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError?.code === '23505'
      ) {
        throw new ConflictException(
          'У сотрудника уже есть паспорт',
        );
      }

      throw error;
    }
  }

  async update(
    employeeId: string,
    data: UpdatePassportDto,
  ) {
    const passport = await this.findByEmployee(employeeId);
    const employee = await this.findEmployee(employeeId);

    this.validateIssuedAt(
      data.issuedAt ?? passport.issuedAt,
      employee.birthDate,
    );

    if (data.series !== undefined) {
      passport.series = data.series;
    }

    if (data.number !== undefined) {
      passport.number = data.number;
    }

    if (data.issuedBy !== undefined) {
      passport.issuedBy = data.issuedBy;
    }

    if (data.issuedAt !== undefined) {
      passport.issuedAt = data.issuedAt;
    }

    if (data.divisionCode !== undefined) {
      passport.divisionCode = data.divisionCode;
    }

    return this.repo.save(passport);
  }
}
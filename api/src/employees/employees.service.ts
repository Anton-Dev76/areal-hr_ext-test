import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';

import { Employee } from './employees.entity';
import { Passport } from '../passports/passports.entity';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly repo: Repository<Employee>,

    @InjectRepository(Passport)
    private readonly passportRepo: Repository<Passport>,
  ) {}

  private validateBirthDate(birthDate: string) {
    const today = new Date().toISOString().slice(0, 10);

    if (birthDate > today) {
      throw new BadRequestException(
        'Дата рождения не может быть в будущем',
      );
    }
  }

  findAll() {
    return this.repo.find({
      where: {
        deletedAt: IsNull(),
      },
      order: {
        lastName: 'ASC',
        firstName: 'ASC',
      },
    });
  }

  async findOne(id: string) {
    const employee = await this.repo.findOne({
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

  async create(data: CreateEmployeeDto) {
    this.validateBirthDate(data.birthDate);

    const employee = this.repo.create({
      lastName: data.lastName,
      firstName: data.firstName,
      middleName: data.middleName ?? null,
      birthDate: data.birthDate,
    });

    return this.repo.save(employee);
  }

  async update(id: string, data: UpdateEmployeeDto) {
    const employee = await this.findOne(id);

    if (data.birthDate !== undefined) {
      this.validateBirthDate(data.birthDate);

      const passport = await this.passportRepo.findOne({
        where: {
          employeeId: id,
        },
      });

      if (
        passport &&
        data.birthDate > passport.issuedAt
      ) {
        throw new BadRequestException(
          'Дата рождения не может быть позже даты выдачи паспорта',
        );
      }

      employee.birthDate = data.birthDate;
    }

    if (data.lastName !== undefined) {
      employee.lastName = data.lastName;
    }

    if (data.firstName !== undefined) {
      employee.firstName = data.firstName;
    }

    if (data.middleName !== undefined) {
      employee.middleName = data.middleName;
    }

    return this.repo.save(employee);
  }

  async remove(id: string) {
    const employee = await this.findOne(id);

    employee.deletedAt = new Date();

    return this.repo.save(employee);
  }
}
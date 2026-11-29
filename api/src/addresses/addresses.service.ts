import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
  Repository,
  IsNull,
  QueryFailedError,
} from 'typeorm';

import { Address } from './addresses.entity';
import { Employee } from '../employees/employees.entity';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@Injectable()
export class AddressesService {
  constructor(
    @InjectRepository(Address)
    private readonly repo: Repository<Address>,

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

  async findByEmployee(employeeId: string) {
    await this.findEmployee(employeeId);

    const address = await this.repo.findOne({
      where: { employeeId },
    });

    if (!address) {
      throw new NotFoundException('Адрес не найден');
    }

    return address;
  }

  async create(data: CreateAddressDto) {
    await this.findEmployee(data.employeeId);

    const existing = await this.repo.findOne({
      where: {
        employeeId: data.employeeId,
      },
    });

    if (existing) {
      throw new ConflictException(
        'У сотрудника уже есть адрес',
      );
    }

    const address = this.repo.create(data);

    try {
      return await this.repo.save(address);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError?.code === '23505'
      ) {
        throw new ConflictException(
          'У сотрудника уже есть адрес',
        );
      }

      throw error;
    }
  }

  async update(
    employeeId: string,
    data: UpdateAddressDto,
  ) {
    const address = await this.findByEmployee(employeeId);

    if (data.region !== undefined) {
      address.region = data.region;
    }

    if (data.city !== undefined) {
      address.city = data.city;
    }

    if (data.street !== undefined) {
      address.street = data.street;
    }

    if (data.house !== undefined) {
      address.house = data.house;
    }

    if (data.building !== undefined) {
      address.building = data.building;
    }

    if (data.apartment !== undefined) {
      address.apartment = data.apartment;
    }

    return this.repo.save(address);
  }
}
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { Department } from '../departments/departments.entity';
import { Employee } from '../employees/employees.entity';
import { Position } from '../positions/positions.entity';
import { CreateHrOperationDto } from './dto/create-hr-operation.dto';
import { UpdateHrOperationDto } from './dto/update-hr-operation.dto';
import { HrOperation } from './hr-operations.entity';

@Injectable()
export class HrOperationsService {
  constructor(
    @InjectRepository(HrOperation) private readonly repo: Repository<HrOperation>,
    private readonly dataSource: DataSource,
  ) {}

  findAll() {
    return this.repo.find({ where: { deletedAt: IsNull() }, order: { createdAt: 'DESC', id: 'DESC' } });
  }

  findByEmployee(employeeId: string) {
    return this.repo.find({ where: { employeeId, deletedAt: IsNull() }, order: { createdAt: 'DESC', id: 'DESC' } });
  }

  async findOne(id: string) {
    const operation = await this.repo.findOne({ where: { id, deletedAt: IsNull() } });
    if (!operation) throw new NotFoundException('Операция не найдена');
    return operation;
  }

  async create(data: CreateHrOperationDto) {
    return this.dataSource.transaction(async (manager) => {
      const employee = await manager.getRepository(Employee).createQueryBuilder('employee')
        .setLock('pessimistic_write').where('employee.id = :id AND employee.deleted_at IS NULL', { id: data.employeeId }).getOne();
      if (!employee) throw new NotFoundException('Сотрудник не найден');
      const repo = manager.getRepository(HrOperation);
      const latest = await repo.findOne({ where: { employeeId: data.employeeId, deletedAt: IsNull() }, order: { createdAt: 'DESC', id: 'DESC' } });
      if (data.type === 'hire' && latest && latest.type !== 'fire') throw new ConflictException('Сотрудник уже принят на работу');
      if (data.type !== 'hire' && (!latest || latest.type === 'fire')) throw new ConflictException('Сначала необходимо принять сотрудника на работу');
      const departmentId = data.type === 'fire' ? latest?.departmentId : data.departmentId;
      const positionId = data.type === 'fire' ? latest?.positionId : data.positionId;
      const salary = data.type === 'fire' ? latest?.salary : data.salary;
      if (!departmentId || !positionId || salary === undefined || salary === null) throw new BadRequestException('Укажите отдел, должность и зарплату');
      if (data.type !== 'fire') {
        if (!await manager.findOne(Department, { where: { id: departmentId, deletedAt: IsNull() } })) throw new NotFoundException('Отдел не найден');
        if (!await manager.findOne(Position, { where: { id: positionId, deletedAt: IsNull() } })) throw new NotFoundException('Должность не найдена');
      }
      return repo.save(repo.create({ employeeId: data.employeeId, type: data.type, departmentId, positionId, salary: String(salary) }));
    });
  }

  async remove(id: string) {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(HrOperation);
      const operation = await repo.findOne({ where: { id, deletedAt: IsNull() } });
      if (!operation) throw new NotFoundException('Операция не найдена');
      await manager.getRepository(Employee).createQueryBuilder('employee').setLock('pessimistic_write').where('employee.id = :id', { id: operation.employeeId }).getOne();
      const latest = await repo.findOne({ where: { employeeId: operation.employeeId, deletedAt: IsNull() }, order: { createdAt: 'DESC', id: 'DESC' } });
      if (!latest || latest.id !== operation.id) throw new ConflictException('Можно удалить только последнюю операцию сотрудника');
      operation.deletedAt = new Date();
      return repo.save(operation);
    });
  }

  async update(id: string, data: UpdateHrOperationDto) {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(HrOperation);
      const operation = await repo.findOne({ where: { id, deletedAt: IsNull() } });
      if (!operation) throw new NotFoundException('Операция не найдена');
      await manager.getRepository(Employee).createQueryBuilder('employee').setLock('pessimistic_write').where('employee.id = :id', { id: operation.employeeId }).getOne();
      const latest = await repo.findOne({ where: { employeeId: operation.employeeId, deletedAt: IsNull() }, order: { createdAt: 'DESC', id: 'DESC' } });
      if (!latest || latest.id !== operation.id) throw new ConflictException('Можно изменить только последнюю операцию сотрудника');
      if (latest.type === 'fire') throw new ConflictException('Операцию увольнения изменить нельзя');
      if (!await manager.findOne(Department, { where: { id: data.departmentId, deletedAt: IsNull() } })) throw new NotFoundException('Отдел не найден');
      if (!await manager.findOne(Position, { where: { id: data.positionId, deletedAt: IsNull() } })) throw new NotFoundException('Должность не найдена');
      latest.departmentId = data.departmentId;
      latest.positionId = data.positionId;
      latest.salary = String(data.salary);
      return repo.save(latest);
    });
  }
}

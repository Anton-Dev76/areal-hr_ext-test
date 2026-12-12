import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Department } from './departments.entity';
import { Organization } from '../organizations/organizations.entity';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private readonly repo: Repository<Department>,

    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
  ) {}

  findAll() {
    return this.repo.find({
      where: { deletedAt: IsNull() },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string) {
    const dept = await this.repo.findOne({
      where: { id, deletedAt: IsNull() },
    });

    if (!dept) {
      throw new NotFoundException('Отдел не найден');
    }

    return dept;
  }

  async create(data: CreateDepartmentDto) {
    const org = await this.orgRepo.findOne({
      where: {
        id: data.organizationId,
        deletedAt: IsNull(),
      },
    });

    if (!org) {
      throw new NotFoundException('Организация не найдена');
    }

    if (data.parentId) {
      const parent = await this.repo.findOne({
        where: {
          id: data.parentId,
          deletedAt: IsNull(),
        },
      });

      if (!parent) {
        throw new NotFoundException('Родительский отдел не найден');
      }

      if (parent.organizationId !== data.organizationId) {
        throw new BadRequestException(
          'Родительский отдел должен принадлежать той же организации',
        );
      }
    }

    const dept = this.repo.create({
      name: data.name,
      comment: data.comment,
      organizationId: data.organizationId,
      parentId: data.parentId ?? null,
    });

    return this.repo.save(dept);
  }

  async update(id: string, data: UpdateDepartmentDto) {
    const dept = await this.findOne(id);

    const organizationId =
      data.organizationId ?? dept.organizationId;

    const parentId =
      data.parentId !== undefined
        ? data.parentId
        : dept.parentId;

    if (data.organizationId) {
      const org = await this.orgRepo.findOne({
        where: {
          id: data.organizationId,
          deletedAt: IsNull(),
        },
      });

      if (!org) {
        throw new NotFoundException('Организация не найдена');
      }
    }

    if (parentId) {
      if (parentId === id) {
        throw new BadRequestException(
          'Отдел не может быть родителем самого себя',
        );
      }

      const parent = await this.repo.findOne({
        where: {
          id: parentId,
          deletedAt: IsNull(),
        },
      });

      if (!parent) {
        throw new NotFoundException(
          'Родительский отдел не найден',
        );
      }

      if (parent.organizationId !== organizationId) {
        throw new BadRequestException(
          'Родительский отдел должен принадлежать той же организации',
        );
      }

      await this.checkCycle(id, parentId);
    }

    if (organizationId !== dept.organizationId) {
      const childrenCount = await this.repo.count({
        where: {
          parentId: id,
          deletedAt: IsNull(),
        },
      });

      if (childrenCount > 0) {
        throw new ConflictException(
          'Нельзя изменить организацию отдела с дочерними отделами',
        );
      }
    }

    Object.assign(dept, data);

    dept.organizationId = organizationId;
    dept.parentId = parentId;

    return this.repo.save(dept);
  }

  async remove(id: string) {
    const dept = await this.findOne(id);

    const childrenCount = await this.repo.count({
      where: {
        parentId: id,
        deletedAt: IsNull(),
      },
    });

    if (childrenCount > 0) {
      throw new ConflictException(
        'Нельзя удалить отдел, у которого есть активные дочерние отделы',
      );
    }

    dept.deletedAt = new Date();

    return this.repo.save(dept);
  }

  private async checkCycle(
    deptId: string,
    newParentId: string,
  ) {
    let currentId: string | null = newParentId;
    const visited = new Set<string>();

    while (currentId) {
      if (currentId === deptId || visited.has(currentId)) {
        throw new BadRequestException(
          'Обнаружен циклический родитель',
        );
      }

      visited.add(currentId);

      const current = await this.repo.findOne({
        where: {
          id: currentId,
          deletedAt: IsNull(),
        },
      });

      if (!current) {
        break;
      }

      currentId = current.parentId;
    }
  }
}

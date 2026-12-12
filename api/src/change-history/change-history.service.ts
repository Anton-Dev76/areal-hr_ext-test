import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChangeHistory } from './change-history.entity';

@Injectable()
export class ChangeHistoryService {
  constructor(
    @InjectRepository(ChangeHistory)
    private readonly repo: Repository<ChangeHistory>,
  ) {}

  findAll() { return this.repo.find({ order: { createdAt: 'DESC' }, take: 500 }); }

  findByEntity(entityType: string, entityId: string) {
    return this.repo.find({ where: { entityType, entityId }, order: { createdAt: 'DESC' }, take: 500 });
  }

  async findOne(id: string) {
    const record = await this.repo.findOne({ where: { id } });
    if (!record) throw new NotFoundException('Запись не найдена');
    return record;
  }

}

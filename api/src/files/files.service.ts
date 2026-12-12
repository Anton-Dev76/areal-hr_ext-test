import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { File } from './files.entity';

@Injectable()
export class FilesService {
  constructor(
    @InjectRepository(File)
    private readonly repo: Repository<File>,
  ) {}

  findAll() { return this.repo.find({ where: { deletedAt: IsNull() } }); }

  findByEmployee(employeeId: string) {
    return this.repo.find({ where: { employeeId, deletedAt: IsNull() } });
  }

  async findOne(id: string) {
    const file = await this.repo.findOne({ where: { id, deletedAt: IsNull() } });
    if (!file) throw new NotFoundException('Файл не найден');
    return file;
  }

  create(data: Partial<File>) {
    const file = this.repo.create({
      employeeId: data.employeeId,
      categoryId: data.categoryId,
      name: data.name,
      storagePath: data.storagePath,
      mimeType: data.mimeType,
    });
    return this.repo.save(file);
  }

  async update(id: string, data: Partial<File>) {
    const file = await this.findOne(id);
    if (data.employeeId !== undefined) file.employeeId = data.employeeId;
    if (data.categoryId !== undefined) file.categoryId = data.categoryId;
    if (data.name !== undefined) file.name = data.name;
    if (data.storagePath !== undefined) file.storagePath = data.storagePath;
    if (data.mimeType !== undefined) file.mimeType = data.mimeType;
    return this.repo.save(file);
  }

  async remove(id: string) {
    const file = await this.findOne(id);
    file.deletedAt = new Date();
    return this.repo.save(file);
  }
}

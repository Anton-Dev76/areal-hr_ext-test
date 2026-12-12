import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, QueryFailedError } from 'typeorm';
import { FileCategory } from './file-categories.entity';
import { CreateFileCategoryDto } from './dto/create-file-category.dto';
import { UpdateFileCategoryDto } from './dto/update-file-category.dto';

@Injectable()
export class FileCategoriesService {
  constructor(
    @InjectRepository(FileCategory)
    private readonly repo: Repository<FileCategory>,
  ) {}

  findAll() { return this.repo.find({ where: { deletedAt: IsNull() } }); }

  async findOne(id: string) {
    const category = await this.repo.findOne({ where: { id, deletedAt: IsNull() } });
    if (!category) throw new NotFoundException('Категория не найдена');
    return category;
  }

  async create(data: CreateFileCategoryDto) {
    const category = this.repo.create({ name: data.name, comment: data.comment ?? undefined });
    try { return await this.repo.save(category); }
    catch (error) { this.handleDatabaseError(error); }
  }

  async update(id: string, data: UpdateFileCategoryDto) {
    const category = await this.findOne(id);
    if (data.name !== undefined) category.name = data.name;
    if (data.comment !== undefined) category.comment = data.comment;
    try { return await this.repo.save(category); }
    catch (error) { this.handleDatabaseError(error); }
  }

  async remove(id: string) {
    const category = await this.findOne(id);
    category.deletedAt = new Date();
    return this.repo.save(category);
  }

  private handleDatabaseError(error: unknown): never {
    if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23505') {
      throw new ConflictException('Категория с таким названием уже существует');
    }
    throw error;
  }
}

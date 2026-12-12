import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { IsNull, Repository } from 'typeorm';
import { Employee } from '../employees/employees.entity';
import { FileCategory } from '../file-categories/file-categories.entity';
import { File } from './files.entity';

type Upload = { buffer: Buffer; originalname: string; mimetype: string; size: number };

@Injectable()
export class FilesService {
  private readonly directory = join(process.cwd(), 'uploads');

  constructor(
    @InjectRepository(File) private readonly repo: Repository<File>,
    @InjectRepository(Employee) private readonly employees: Repository<Employee>,
    @InjectRepository(FileCategory) private readonly categories: Repository<FileCategory>,
  ) {}

  findByEmployee(employeeId: string) {
    return this.repo.find({ where: { employeeId, deletedAt: IsNull() }, order: { createdAt: 'DESC' } });
  }

  async findOne(id: string) {
    const file = await this.repo.findOne({ where: { id, deletedAt: IsNull() } });
    if (!file) throw new NotFoundException('Файл не найден');
    return file;
  }

  async upload(upload: Upload, employeeId: string, categoryId: string, name?: string) {
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(upload.mimetype)) {
      throw new BadRequestException('Допускаются только PDF, JPEG и PNG');
    }
    const employee = await this.employees.findOne({ where: { id: employeeId, deletedAt: IsNull() } });
    if (!employee) throw new NotFoundException('Сотрудник не найден');
    const category = await this.categories.findOne({ where: { id: categoryId, deletedAt: IsNull() } });
    if (!category) throw new NotFoundException('Категория не найдена');
    const filename = randomUUID();
    const displayName = (typeof name === 'string' ? name.trim() : '') || upload.originalname;
    if (displayName.length > 255) throw new BadRequestException('Название слишком длинное');
    await mkdir(this.directory, { recursive: true });
    const path = join(this.directory, filename);
    await writeFile(path, upload.buffer, { flag: 'wx' });
    try {
      return await this.repo.save(this.repo.create({ employeeId, categoryId, name: displayName, storagePath: filename, mimeType: upload.mimetype }));
    } catch (error) {
      await unlink(path).catch(() => undefined);
      throw error;
    }
  }

  async download(id: string) {
    const file = await this.findOne(id);
    if (!/^[0-9a-f-]{36}$/i.test(file.storagePath)) throw new NotFoundException('Файл недоступен');
    try {
      return { file, buffer: await readFile(join(this.directory, file.storagePath)) };
    } catch {
      throw new NotFoundException('Содержимое файла не найдено');
    }
  }

  async remove(id: string) {
    const file = await this.findOne(id);
    file.deletedAt = new Date();
    return this.repo.save(file);
  }

  async rename(id: string, name: string) {
    const file = await this.findOne(id);
    file.name = name;
    return this.repo.save(file);
  }
}

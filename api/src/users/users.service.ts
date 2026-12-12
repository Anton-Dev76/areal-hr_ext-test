import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { IsNull, QueryFailedError, Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './users.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  findAll() { return this.repo.find({ where: { deletedAt: IsNull() }, order: { lastName: 'ASC', firstName: 'ASC' } }); }

  async findOne(id: string) {
    const user = await this.repo.findOne({ where: { id, deletedAt: IsNull() } });
    if (!user) throw new NotFoundException('Пользователь не найден');
    return user;
  }

  async create(data: CreateUserDto) {
    const user = this.repo.create({
      lastName: data.lastName, firstName: data.firstName, middleName: data.middleName ?? null,
      login: data.login, role: data.role,
      passwordHash: await argon2.hash(data.password, { type: argon2.argon2id }),
    });
    try { await this.repo.save(user); return await this.findOne(user.id); }
    catch (error) { this.handleDatabaseError(error); }
  }

  async update(id: string, data: UpdateUserDto) {
    const user = await this.findOne(id);
    if (data.lastName !== undefined) user.lastName = data.lastName;
    if (data.firstName !== undefined) user.firstName = data.firstName;
    if (data.middleName !== undefined) user.middleName = data.middleName;
    if (data.login !== undefined) user.login = data.login;
    if (data.role !== undefined) user.role = data.role;
    if (data.password !== undefined) user.passwordHash = await argon2.hash(data.password, { type: argon2.argon2id });
    try { await this.repo.save(user); return await this.findOne(id); }
    catch (error) { this.handleDatabaseError(error); }
  }

  async remove(id: string) {
    const user = await this.findOne(id);
    user.deletedAt = new Date();
    await this.repo.save(user);
    return { id: user.id, deleted: true };
  }

  private handleDatabaseError(error: unknown): never {
    if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23505') {
      throw new ConflictException('Пользователь с таким логином уже существует');
    }
    throw error;
  }
}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
import { File } from './files.entity';
import { Employee } from '../employees/employees.entity';
import { FileCategory } from '../file-categories/file-categories.entity';

@Module({
  imports: [TypeOrmModule.forFeature([File, Employee, FileCategory])],
  controllers: [FilesController],
  providers: [FilesService],
})
export class FilesModule {}

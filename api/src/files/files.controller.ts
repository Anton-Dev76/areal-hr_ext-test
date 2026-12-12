import { BadRequestException, Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Res, StreamableFile, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { FilesService } from './files.service';
import { UpdateFileDto } from './dto/update-file.dto';

type Upload = { buffer: Buffer; originalname: string; mimetype: string; size: number };

@Controller('files')
export class FilesController {
  constructor(private readonly service: FilesService) {}

  @Get('employee/:employeeId')
  findByEmployee(@Param('employeeId', ParseUUIDPipe) id: string) {
    return this.service.findByEmployee(id);
  }

  @Get(':id/download')
  async download(@Param('id', ParseUUIDPipe) id: string, @Res({ passthrough: true }) response: Response) {
    const { file, buffer } = await this.service.download(id);
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(buffer);
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  upload(
    @UploadedFile() upload: Upload | undefined,
    @Body('employeeId', ParseUUIDPipe) employeeId: string,
    @Body('categoryId', ParseUUIDPipe) categoryId: string,
    @Body('name') name?: string,
  ) {
    if (!upload) throw new BadRequestException('Выберите файл');
    return this.service.upload(upload, employeeId, categoryId, name);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }

  @Put(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() data: UpdateFileDto) {
    return this.service.rename(id, data.name);
  }
}

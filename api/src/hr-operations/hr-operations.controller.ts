import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { CreateHrOperationDto } from './dto/create-hr-operation.dto';
import { UpdateHrOperationDto } from './dto/update-hr-operation.dto';
import { HrOperationsService } from './hr-operations.service';

@Controller('hr-operations')
export class HrOperationsController {
  constructor(private readonly service: HrOperationsService) {}

  @Get() findAll() { return this.service.findAll(); }
  @Get('employee/:employeeId') findByEmployee(@Param('employeeId', ParseUUIDPipe) id: string) { return this.service.findByEmployee(id); }
  @Get(':id') findOne(@Param('id', ParseUUIDPipe) id: string) { return this.service.findOne(id); }
  @Post() create(@Body() body: CreateHrOperationDto) { return this.service.create(body); }
  @Put(':id') update(@Param('id', ParseUUIDPipe) id: string, @Body() body: UpdateHrOperationDto) { return this.service.update(id, body); }
  @Delete(':id') remove(@Param('id', ParseUUIDPipe) id: string) { return this.service.remove(id); }
}

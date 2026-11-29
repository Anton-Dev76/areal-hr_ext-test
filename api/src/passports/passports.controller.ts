import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  ParseUUIDPipe,
} from '@nestjs/common';

import { PassportsService } from './passports.service';
import { CreatePassportDto } from './dto/create-passport.dto';
import { UpdatePassportDto } from './dto/update-passport.dto';

@Controller('passports')
export class PassportsController {
  constructor(
    private readonly service: PassportsService,
  ) {}

  @Get('employee/:employeeId')
  findByEmployee(
    @Param('employeeId', ParseUUIDPipe)
    employeeId: string,
  ) {
    return this.service.findByEmployee(employeeId);
  }

  @Post()
  create(@Body() body: CreatePassportDto) {
    return this.service.create(body);
  }

  @Put('employee/:employeeId')
  update(
    @Param('employeeId', ParseUUIDPipe)
    employeeId: string,
    @Body() body: UpdatePassportDto,
  ) {
    return this.service.update(employeeId, body);
  }
}
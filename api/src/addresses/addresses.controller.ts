import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  ParseUUIDPipe,
} from '@nestjs/common';

import { AddressesService } from './addresses.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@Controller('addresses')
export class AddressesController {
  constructor(
    private readonly service: AddressesService,
  ) {}

  @Get('employee/:employeeId')
  findByEmployee(
    @Param('employeeId', ParseUUIDPipe)
    employeeId: string,
  ) {
    return this.service.findByEmployee(employeeId);
  }

  @Post()
  create(@Body() body: CreateAddressDto) {
    return this.service.create(body);
  }

  @Put('employee/:employeeId')
  update(
    @Param('employeeId', ParseUUIDPipe)
    employeeId: string,
    @Body() body: UpdateAddressDto,
  ) {
    return this.service.update(employeeId, body);
  }
}
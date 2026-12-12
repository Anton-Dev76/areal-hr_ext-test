import { IsIn, IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class CreateHrOperationDto {
  @IsUUID()
  employeeId: string;

  @IsIn(['hire', 'change', 'fire'])
  type: 'hire' | 'change' | 'fire';

  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @IsOptional()
  @IsUUID()
  positionId?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  salary?: number;
}

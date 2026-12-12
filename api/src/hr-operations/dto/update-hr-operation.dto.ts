import { IsNumber, IsUUID, Max, Min } from 'class-validator';

export class UpdateHrOperationDto {
  @IsUUID()
  departmentId: string;

  @IsUUID()
  positionId: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  salary: number;
}

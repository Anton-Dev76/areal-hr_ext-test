import { Transform } from 'class-transformer';
import { IsString, IsNotEmpty, ValidateIf } from 'class-validator';

export class UpdatePositionDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  name?: string;
}
import { Transform } from 'class-transformer';
import {
  IsString,
  IsNotEmpty,
  IsDateString,
  Matches,
  ValidateIf,
} from 'class-validator';

export class UpdatePassportDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/^\d{4}$/)
  series?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/^\d{6}$/)
  number?: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  issuedBy?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  issuedAt?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/^\d{3}-\d{3}$/)
  divisionCode?: string;
}
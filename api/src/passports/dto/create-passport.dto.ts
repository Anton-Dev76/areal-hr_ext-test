import { Transform } from 'class-transformer';
import {
  IsUUID,
  IsString,
  IsNotEmpty,
  IsDateString,
  Matches,
} from 'class-validator';

export class CreatePassportDto {
  @IsUUID()
  employeeId: string;

  @IsString()
  @Matches(/^\d{4}$/, {
    message: 'Серия паспорта должна содержать 4 цифры',
  })
  series: string;

  @IsString()
  @Matches(/^\d{6}$/, {
    message: 'Номер паспорта должен содержать 6 цифр',
  })
  number: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  issuedBy: string;

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  issuedAt: string;

  @IsString()
  @Matches(/^\d{3}-\d{3}$/, {
    message: 'Код подразделения должен иметь формат 000-000',
  })
  divisionCode: string;
}
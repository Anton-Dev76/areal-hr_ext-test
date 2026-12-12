import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

export class UpdateUserDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @ValidateIf((_, value) => value !== undefined) @IsString() @IsNotEmpty() @MaxLength(100) lastName?: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @ValidateIf((_, value) => value !== undefined) @IsString() @IsNotEmpty() @MaxLength(100) firstName?: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() || null : value)
  @IsOptional() @IsString() @MaxLength(100) middleName?: string | null;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @ValidateIf((_, value) => value !== undefined) @IsString() @IsNotEmpty() @MaxLength(100) @Matches(/^[a-zA-Z0-9._-]+$/) login?: string;

  @ValidateIf((_, value) => value !== undefined) @IsString() @MinLength(8) @MaxLength(128) password?: string;

  @ValidateIf((_, value) => value !== undefined) @IsIn(['admin', 'manager']) role?: 'admin' | 'manager';
}

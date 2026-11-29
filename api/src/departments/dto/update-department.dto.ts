import {
  IsString,
  IsUUID,
  IsOptional,
  IsNotEmpty,
  ValidateIf,
} from 'class-validator';

export class UpdateDepartmentDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsString()
  @IsOptional()
  comment?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  organizationId?: string;

  @IsUUID()
  @IsOptional()
  parentId?: string | null;
}

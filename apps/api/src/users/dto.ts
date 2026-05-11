import { IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { VISIBILITIES, Visibility } from '@questory/shared';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Length(2, 24)
  nickname?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  avatar_seed?: string;

  @IsOptional()
  @IsIn(VISIBILITIES)
  default_visibility?: Visibility;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  timezone?: string;
}

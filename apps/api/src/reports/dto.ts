import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { REPORT_REASONS, ReportReason } from '@questory/shared';

export class CreateReportDto {
  @IsOptional()
  @IsUUID()
  target_user_id?: string;

  @IsOptional()
  @IsUUID()
  target_post_id?: string;

  @IsIn(REPORT_REASONS)
  reason!: ReportReason;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}

export class CreateBlockDto {
  @IsUUID()
  blocked_user_id!: string;
}

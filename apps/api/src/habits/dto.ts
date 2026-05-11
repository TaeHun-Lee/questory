import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  Min,
  Max,
} from 'class-validator';
import {
  DIFFICULTIES,
  Difficulty,
  HABIT_FREQUENCIES,
  HabitFrequency,
  STAT_TYPES,
  StatType,
  VISIBILITIES,
  Visibility,
} from '@questory/shared';

export class CreateHabitDto {
  @IsString()
  @Length(1, 80)
  title!: string;

  @IsString()
  @Length(1, 40)
  category!: string;

  @IsIn(STAT_TYPES)
  stat_type!: StatType;

  @IsIn(HABIT_FREQUENCIES)
  frequency!: HabitFrequency;

  @IsIn(DIFFICULTIES)
  difficulty!: Difficulty;

  @IsOptional()
  @IsIn(VISIBILITIES)
  visibility?: Visibility;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(7)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  @Type(() => Number)
  weekdays?: number[];
}

export class UpdateHabitDto {
  @IsOptional()
  @IsString()
  @Length(1, 80)
  title?: string;

  @IsOptional()
  @IsString()
  @Length(1, 40)
  category?: string;

  @IsOptional()
  @IsIn(STAT_TYPES)
  stat_type?: StatType;

  @IsOptional()
  @IsIn(HABIT_FREQUENCIES)
  frequency?: HabitFrequency;

  @IsOptional()
  @IsIn(DIFFICULTIES)
  difficulty?: Difficulty;

  @IsOptional()
  @IsIn(VISIBILITIES)
  visibility?: Visibility;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(7)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  @Type(() => Number)
  weekdays?: number[];
}

export class CompleteHabitDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  scheduled_date?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  client_note?: string;
}

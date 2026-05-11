import { IsIn } from 'class-validator';
import { REACTION_TYPES, ReactionType } from '@questory/shared';

export class CreateReactionDto {
  @IsIn(REACTION_TYPES)
  reaction_type!: ReactionType;
}

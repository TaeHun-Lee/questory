import { ConflictException } from '@nestjs/common';

export function assertNoExistingHabitLog(existingLog: { id: string } | null): void {
  if (existingLog) {
    throw new ConflictException('이미 오늘 완료했습니다.');
  }
}

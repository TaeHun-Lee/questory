import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type Db = PrismaService | Prisma.TransactionClient;

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async log(
    userId: string | null,
    eventName: string,
    properties: Prisma.InputJsonObject = {},
    db: Db = this.prisma,
  ) {
    return db.eventLog.create({
      data: {
        userId,
        eventName,
        properties,
      },
    });
  }
}

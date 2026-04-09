import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Connected to PostgreSQL via Prisma');
    await this.$executeRaw`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_card
      ON card_requests(document_number)
      WHERE status IN ('PENDING', 'ISSUED')
    `;
    this.logger.log('Partial unique index ensured on card_requests');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}

import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../database/prisma.service';
import { KafkaService } from '../kafka/kafka.service';
import { cardRequestsTotal } from '../monitoring/metrics';
import type { IssueCardDto } from './dto/issue-card.dto';

export interface IssueCardResult {
  requestId: string;
  status: 'PENDING';
}

@Injectable()
export class CardsService {
  private readonly logger = new Logger(CardsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly kafkaService: KafkaService,
  ) {}

  async issueCard(dto: IssueCardDto): Promise<IssueCardResult> {
    await this.checkActiveCard(dto.documentNumber);

    const requestId = uuidv4();

    await this.prisma.cardRequest.create({
      data: {
        requestId,
        documentType: dto.documentType,
        documentNumber: dto.documentNumber,
        email: dto.email,
        age: dto.age,
        cardType: dto.cardType,
        currency: dto.currency,
        status: 'PENDING',
        forceError: dto.forceError ?? false,
      },
    });

    await this.kafkaService.publishCardRequested({
      requestId,
      documentType: dto.documentType,
      documentNumber: dto.documentNumber,
      email: dto.email,
      age: dto.age,
      cardType: dto.cardType,
      currency: dto.currency,
      status: 'PENDING',
      forceError: dto.forceError ?? false,
    });

    cardRequestsTotal.inc({ status: 'accepted' });
    this.logger.log(`Card request accepted — requestId: ${requestId}`);

    return { requestId, status: 'PENDING' };
  }

  private async checkActiveCard(documentNumber: string): Promise<void> {
    const count = await this.prisma.cardRequest.count({
      where: {
        documentNumber,
        status: { in: ['PENDING', 'ISSUED'] },
      },
    });

    if (count > 0) {
      cardRequestsTotal.inc({ status: 'conflict' });
      throw new ConflictException('Customer already has a pending or issued card');
    }
  }
}

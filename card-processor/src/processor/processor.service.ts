import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { SimulatorService } from '../simulator/simulator.service';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import {
  processingTotal,
  dlqTotal,
  processingDuration,
  retryAttemptsTotal,
} from '../monitoring/metrics';
import type { CardRequestedEventData } from '../common/types';

const RETRY_DELAYS_MS = [1000, 2000, 4000];
const MAX_RETRIES = 3;

@Injectable()
export class ProcessorService {
  private readonly logger = new Logger(ProcessorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly simulator: SimulatorService,
    private readonly kafkaProducer: KafkaProducerService,
  ) {}

  /**
   * Processes a card request with exponential backoff retry:
   * attempt 1 → wait 1s → attempt 2 → wait 2s → attempt 3 → wait 4s → attempt 4 → DLQ
   */
  async processWithRetry(eventData: CardRequestedEventData): Promise<void> {
    const { requestId, forceError } = eventData;
    const timer = processingDuration.startTimer();
    let lastError: Error = new Error('Unknown error');

    for (let attempt = 1; attempt <= MAX_RETRIES + 1; attempt++) {
      try {
        this.logger.log(`Processing card request — requestId: ${requestId}, attempt: ${attempt}`);
        await this.simulator.simulateExternalLoad(forceError);
        await this.persistAndPublishSuccess(eventData);

        timer({ result: 'success' });
        processingTotal.inc({ result: 'success' });
        this.logger.log(`Card issued successfully — requestId: ${requestId}`);
        return;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));

        if (attempt <= MAX_RETRIES) {
          const delay = RETRY_DELAYS_MS[attempt - 1];
          retryAttemptsTotal.inc();
          this.logger.warn(
            `Attempt ${attempt} failed for requestId: ${requestId}. ` +
              `Retrying in ${delay}ms — error: ${lastError.message}`,
          );
          await this.sleep(delay);
        }
      }
    }

    // All retries exhausted
    const totalAttempts = MAX_RETRIES + 1;
    await this.prisma.cardRequest.update({
      where: { requestId },
      data: { status: 'FAILED' },
    });
    await this.kafkaProducer.publishToDlq(eventData, lastError.message, totalAttempts);

    timer({ result: 'failed' });
    processingTotal.inc({ result: 'failed' });
    dlqTotal.inc();
    this.logger.error(
      `Card processing exhausted ${totalAttempts} attempts — requestId: ${requestId}, sent to DLQ`,
    );
  }

  private async persistAndPublishSuccess(eventData: CardRequestedEventData): Promise<void> {
    const cardId = randomUUID();
    const cardNumber = this.generateCardNumber();
    const expiryDate = this.generateExpiry();
    const cvv = this.generateCvv();

    // Atomic transaction: insert card + update request status
    await this.prisma.$transaction([
      this.prisma.card.create({
        data: { id: cardId, requestId: eventData.requestId, cardNumber, expiryDate, cvv },
      }),
      this.prisma.cardRequest.update({
        where: { requestId: eventData.requestId },
        data: { status: 'ISSUED' },
      }),
    ]);

    await this.kafkaProducer.publishCardIssued({
      requestId: eventData.requestId,
      documentType: eventData.documentType,
      documentNumber: eventData.documentNumber,
      email: eventData.email,
      age: eventData.age,
      cardType: eventData.cardType,
      currency: eventData.currency,
      status: 'ISSUED',
      card: { id: cardId, number: cardNumber, expiryDate, cvv },
    });
  }

  private generateCardNumber(): string {
    const digits = Array.from({ length: 15 }, () => Math.floor(Math.random() * 10));
    return '4' + digits.join('');
  }

  private generateExpiry(): string {
    const now = new Date();
    const year = now.getFullYear() + 3;
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${month}/${year}`;
  }

  private generateCvv(): string {
    return String(Math.floor(100 + Math.random() * 900));
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

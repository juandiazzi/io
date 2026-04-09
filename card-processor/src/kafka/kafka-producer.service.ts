import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kafka, Partitioners, Producer } from 'kafkajs';
import type {
  CloudEvent,
  CardIssuedEventData,
  CardDlqEventData,
  CardRequestedEventData,
} from '../common/types';

@Injectable()
export class KafkaProducerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaProducerService.name);
  private readonly producer: Producer;
  private readonly topicIssued: string;
  private readonly topicDlq: string;
  private eventCounter = 0;

  constructor(private readonly config: ConfigService) {
    const kafka = new Kafka({
      clientId: 'card-processor-producer',
      brokers: this.config.get<string[]>('kafka.brokers') ?? ['localhost:9092'],
    });
    this.producer = kafka.producer({
      createPartitioner: Partitioners.LegacyPartitioner,
    });
    this.topicIssued = this.config.get<string>('kafka.topicIssued') ?? 'io.cards.issued.v1';
    this.topicDlq = this.config.get<string>('kafka.topicDlq') ?? 'io.card.requested.v1.dlq';
  }

  async onModuleInit(): Promise<void> {
    await this.producer.connect();
    this.logger.log('Kafka producer connected');
  }

  async onModuleDestroy(): Promise<void> {
    await this.producer.disconnect();
  }

  async publishCardIssued(data: CardIssuedEventData): Promise<void> {
    const event: CloudEvent<CardIssuedEventData> = {
      specversion: '1.0',
      id: ++this.eventCounter,
      source: data.requestId,
      type: this.topicIssued,
      time: new Date().toISOString(),
      datacontenttype: 'application/json',
      data,
    };
    await this.producer.send({
      topic: this.topicIssued,
      messages: [{ key: data.requestId, value: JSON.stringify(event) }],
    });
    this.logger.log(`Published CardIssued event — requestId: ${data.requestId}`);
  }

  async publishToDlq(
    originalPayload: CardRequestedEventData,
    errorMessage: string,
    attempts: number,
  ): Promise<void> {
    const dlqData: CardDlqEventData = {
      requestId: originalPayload.requestId,
      attempts,
      error: { message: errorMessage },
      originalPayload,
    };
    const event: CloudEvent<CardDlqEventData> = {
      specversion: '1.0',
      id: ++this.eventCounter,
      source: originalPayload.requestId,
      type: this.topicDlq,
      time: new Date().toISOString(),
      datacontenttype: 'application/json',
      data: dlqData,
    };
    await this.producer.send({
      topic: this.topicDlq,
      messages: [{ key: originalPayload.requestId, value: JSON.stringify(event) }],
    });
    this.logger.warn(
      `Published DLQ event — requestId: ${originalPayload.requestId}, attempts: ${attempts}`,
    );
  }
}

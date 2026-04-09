import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kafka, Partitioners, Producer } from 'kafkajs';
import type { CloudEvent, CardRequestedEventData } from '../common/types';

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaService.name);
  private readonly producer: Producer;
  private readonly topicRequested: string;
  private eventCounter = 0;

  constructor(private readonly config: ConfigService) {
    const kafka = new Kafka({
      clientId: 'card-issuer',
      brokers: this.config.get<string[]>('kafka.brokers') ?? ['localhost:9092'],
    });
    this.producer = kafka.producer({
      createPartitioner: Partitioners.LegacyPartitioner,
    });
    this.topicRequested = this.config.get<string>('kafka.topicRequested') ?? 'io.card.requested.v1';
  }

  async onModuleInit(): Promise<void> {
    await this.producer.connect();
    this.logger.log('Kafka producer connected');
  }

  async onModuleDestroy(): Promise<void> {
    await this.producer.disconnect();
    this.logger.log('Kafka producer disconnected');
  }

  async publishCardRequested(data: CardRequestedEventData): Promise<void> {
    const event: CloudEvent<CardRequestedEventData> = {
      specversion: '1.0',
      id: ++this.eventCounter,
      source: data.requestId,
      type: this.topicRequested,
      time: new Date().toISOString(),
      datacontenttype: 'application/json',
      data,
    };

    await this.producer.send({
      topic: this.topicRequested,
      messages: [{ key: data.requestId, value: JSON.stringify(event) }],
    });

    this.logger.log(`Published CardRequested event — requestId: ${data.requestId}`);
  }
}

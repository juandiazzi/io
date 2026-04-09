import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Consumer, Kafka, Partitioners } from 'kafkajs';
import { ProcessorService } from '../processor/processor.service';
import type { CloudEvent, CardRequestedEventData } from '../common/types';

@Injectable()
export class KafkaConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaConsumerService.name);
  private readonly kafka: Kafka;
  private readonly consumer: Consumer;
  private readonly topicRequested: string;

  constructor(
    private readonly config: ConfigService,
    private readonly processorService: ProcessorService,
  ) {
    this.kafka = new Kafka({
      clientId: 'card-processor-consumer',
      brokers: this.config.get<string[]>('kafka.brokers') ?? ['localhost:9092'],
    });
    this.consumer = this.kafka.consumer({
      groupId: this.config.get<string>('kafka.groupId') ?? 'card-processor-group',
    });
    this.topicRequested =
      this.config.get<string>('kafka.topicRequested') ?? 'io.card.requested.v1';
  }

  async onModuleInit(): Promise<void> {
    // Ensure topic exists before subscribing (avoids UNKNOWN_TOPIC race condition
    // when Kafka auto-creates topics asynchronously on first producer connect)
    await this.ensureTopicExists();

    await this.consumer.connect();
    await this.consumer.subscribe({ topic: this.topicRequested, fromBeginning: false });

    await this.consumer.run({
      eachMessage: async ({ message }) => {
        if (!message.value) return;

        let event: CloudEvent<CardRequestedEventData>;
        try {
          event = JSON.parse(message.value.toString()) as CloudEvent<CardRequestedEventData>;
        } catch {
          this.logger.error('Failed to parse Kafka message — skipping');
          return;
        }

        // Retry logic is handled inside processWithRetry.
        // We never re-throw here so the offset is always committed,
        // preventing infinite re-delivery from Kafka.
        await this.processorService.processWithRetry(event.data);
      },
    });

    this.logger.log(`Consuming topic: ${this.topicRequested}`);
  }

  async onModuleDestroy(): Promise<void> {
    await this.consumer.disconnect();
    this.logger.log('Kafka consumer disconnected');
  }

  /** Use the Admin API to guarantee the topic exists before subscribing. */
  private async ensureTopicExists(): Promise<void> {
    const admin = this.kafka.admin();
    try {
      await admin.connect();
      await admin.createTopics({
        waitForLeaders: true,
        topics: [{ topic: this.topicRequested, numPartitions: 1, replicationFactor: 1 }],
      });
      this.logger.log(`Topic ensured: ${this.topicRequested}`);
    } catch (err: unknown) {
      // TOPIC_ALREADY_EXISTS is expected on restarts — not an error
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('TOPIC_ALREADY_EXISTS')) {
        this.logger.warn(`Topic creation warning: ${msg}`);
      }
    } finally {
      await admin.disconnect();
    }
  }
}

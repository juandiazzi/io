import { Module } from '@nestjs/common';
import { KafkaConsumerService } from './kafka-consumer.service';
import { ProcessorModule } from '../processor/processor.module';

/**
 * KafkaModule registers only the Consumer.
 * The Producer lives in KafkaProducerModule (imported by ProcessorModule)
 * to avoid circular dependencies:
 *   KafkaConsumerService → ProcessorService → KafkaProducerService
 */
@Module({
  imports: [ProcessorModule],
  providers: [KafkaConsumerService],
})
export class KafkaModule {}

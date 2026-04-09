import { Module } from '@nestjs/common';
import { ProcessorService } from './processor.service';
import { DatabaseModule } from '../database/database.module';
import { SimulatorModule } from '../simulator/simulator.module';
import { KafkaProducerModule } from '../kafka/kafka-producer.module';

@Module({
  imports: [DatabaseModule, SimulatorModule, KafkaProducerModule],
  providers: [ProcessorService],
  exports: [ProcessorService],
})
export class ProcessorModule {}

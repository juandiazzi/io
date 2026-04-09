import { Test, TestingModule } from '@nestjs/testing';
import { ProcessorService } from '../src/processor/processor.service';
import { PrismaService } from '../src/database/prisma.service';
import { SimulatorService } from '../src/simulator/simulator.service';
import { KafkaProducerService } from '../src/kafka/kafka-producer.service';
import { CardRequestedEventData } from '../src/common/types';
import { randomUUID } from 'crypto';

jest.mock('crypto', () => ({
  ...jest.requireActual('crypto'),
  randomUUID: jest.fn(() => 'card-id-uuid'),
}));

describe('ProcessorService', () => {
  let service: ProcessorService;
  let prismaMock: any;
  let simulatorMock: any;
  let kafkaProducerMock: any;

  beforeEach(async () => {
    prismaMock = {
      cardRequest: {
        update: jest.fn().mockResolvedValue({}),
      },
      card: {
        create: jest.fn().mockResolvedValue({}),
      },
      $transaction: jest.fn().mockResolvedValue([{}, {}]),
    };

    simulatorMock = {
      simulateExternalLoad: jest.fn().mockResolvedValue(undefined),
    };

    kafkaProducerMock = {
      publishCardIssued: jest.fn().mockResolvedValue(undefined),
      publishToDlq: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProcessorService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: SimulatorService, useValue: simulatorMock },
        { provide: KafkaProducerService, useValue: kafkaProducerMock },
      ],
    }).compile();

    service = module.get<ProcessorService>(ProcessorService);
  });

  const mockEventData: CardRequestedEventData = {
    requestId: 'req-123',
    documentType: 'DNI',
    documentNumber: '12345678',
    email: 'user@example.com',
    age: 30,
    cardType: 'VISA',
    currency: 'PEN',
    status: 'PENDING',
    forceError: false,
  };

  describe('processWithRetry', () => {
    // Test 1: Success on first attempt
    it('should process card request successfully on first attempt', async () => {
      await service.processWithRetry(mockEventData);

      expect(simulatorMock.simulateExternalLoad).toHaveBeenCalledTimes(1);
      expect(kafkaProducerMock.publishCardIssued).toHaveBeenCalled();
      expect(kafkaProducerMock.publishToDlq).not.toHaveBeenCalled();
    });

    // Test 2: Retry with exponential backoff on failures
    it('should retry with exponential backoff on simulator failures', async () => {
      // Fail twice, succeed on third attempt
      simulatorMock.simulateExternalLoad
        .mockRejectedValueOnce(new Error('External service failed'))
        .mockRejectedValueOnce(new Error('External service failed'))
        .mockResolvedValueOnce(undefined);

      const startTime = Date.now();
      await service.processWithRetry(mockEventData);
      const duration = Date.now() - startTime;

      // Should have called simulator 3 times (fail, retry, fail, retry, succeed)
      expect(simulatorMock.simulateExternalLoad).toHaveBeenCalledTimes(3);
      
      // Should take at least 3 seconds (1s + 2s delays)
      expect(duration).toBeGreaterThanOrEqual(3000);

      expect(kafkaProducerMock.publishCardIssued).toHaveBeenCalled();
      expect(kafkaProducerMock.publishToDlq).not.toHaveBeenCalled();
    }, 15000);

    // Test 3: Send to DLQ after exhausting all retries
    it('should send to DLQ after exhausting all retry attempts', async () => {
      // Fail all attempts (4 total: 3 retries + 1 initial)
      simulatorMock.simulateExternalLoad.mockRejectedValue(
        new Error('External service failed'),
      );

      await service.processWithRetry(mockEventData);

      expect(simulatorMock.simulateExternalLoad).toHaveBeenCalledTimes(4);
      expect(prismaMock.cardRequest.update).toHaveBeenCalledWith({
        where: { requestId: 'req-123' },
        data: { status: 'FAILED' },
      });
      expect(kafkaProducerMock.publishToDlq).toHaveBeenCalledWith(
        mockEventData,
        'External service failed',
        4,
      );
      expect(kafkaProducerMock.publishCardIssued).not.toHaveBeenCalled();
    }, 15000);

    // Test 4: Persist card and update status on success
    it('should persist card and update request status to ISSUED on success', async () => {
      await service.processWithRetry(mockEventData);

      expect(prismaMock.$transaction).toHaveBeenCalled();
      expect(kafkaProducerMock.publishCardIssued).toHaveBeenCalledWith(
        expect.objectContaining({
          requestId: 'req-123',
          status: 'ISSUED',
          card: expect.objectContaining({
            id: 'card-id-uuid',
          }),
        }),
      );
    });

    // Test 5: Handle forceError flag
    it('should fail immediately when forceError is true', async () => {
      const eventWithForceError = { ...mockEventData, forceError: true };

      // Even with success simulator, it should fail due to forceError
      simulatorMock.simulateExternalLoad.mockImplementation((forceError: boolean) => {
        if (forceError) {
          return Promise.reject(new Error('External card-issuing service failed'));
        }
        return Promise.resolve();
      });

      await service.processWithRetry(eventWithForceError);

      // Should exhaust all retries
      expect(simulatorMock.simulateExternalLoad).toHaveBeenCalledTimes(4);
      expect(kafkaProducerMock.publishToDlq).toHaveBeenCalled();
    }, 15000);
  });
});

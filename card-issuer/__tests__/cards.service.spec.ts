import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { CardsService } from '../src/cards/cards.service';
import { PrismaService } from '../src/database/prisma.service';
import { KafkaService } from '../src/kafka/kafka.service';
import { IssueCardDto, DocumentType, CardType, Currency } from '../src/cards/dto/issue-card.dto';

jest.mock('uuid', () => ({
  v4: jest.fn(() => 'test-uuid-1234'),
}));

describe('CardsService', () => {
  let service: CardsService;
  let prismaMock: any;
  let kafkaMock: any;

  beforeEach(async () => {
    prismaMock = {
      cardRequest: {
        count: jest.fn().mockResolvedValue(0),
        create: jest.fn().mockResolvedValue({}),
      },
    };

    kafkaMock = {
      publishCardRequested: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CardsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: KafkaService, useValue: kafkaMock },
      ],
    }).compile();

    service = module.get<CardsService>(CardsService);
  });

  describe('issueCard', () => {
    const validDto: IssueCardDto = {
      documentType: DocumentType.DNI,
      documentNumber: '12345678',
      email: 'user@example.com',
      age: 30,
      cardType: CardType.VISA,
      currency: Currency.PEN,
      forceError: false,
    };

    // Test 1: Issue card successfully
    it('should issue a card and return request ID with PENDING status', async () => {
      const result = await service.issueCard(validDto);

      expect(result).toEqual({
        requestId: 'test-uuid-1234',
        status: 'PENDING',
      });
      expect(prismaMock.cardRequest.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          requestId: 'test-uuid-1234',
          documentType: 'DNI',
          documentNumber: '12345678',
          email: 'user@example.com',
          age: 30,
          status: 'PENDING',
        }),
      });
    });

    // Test 2: Throw ConflictException when customer has active card
    it('should throw ConflictException when customer already has a pending or issued card', async () => {
      prismaMock.cardRequest.count.mockResolvedValueOnce(1);

      await expect(service.issueCard(validDto)).rejects.toThrow(
        ConflictException,
      );
      expect(prismaMock.cardRequest.create).not.toHaveBeenCalled();
    });

    // Test 3: Publish card request to Kafka
    it('should publish card request event to Kafka', async () => {
      await service.issueCard(validDto);

      expect(kafkaMock.publishCardRequested).toHaveBeenCalledWith(
        expect.objectContaining({
          requestId: 'test-uuid-1234',
          documentType: 'DNI',
          documentNumber: '12345678',
          email: 'user@example.com',
          forceError: false,
        }),
      );
    });

    // Test 4: Handle forceError flag correctly
    it('should set forceError to false when not provided', async () => {
      const dtoWithoutForceError = { ...validDto };
      delete dtoWithoutForceError.forceError;

      await service.issueCard(dtoWithoutForceError);

      expect(prismaMock.cardRequest.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          forceError: false,
        }),
      });
    });

    // Test 5: Check for active card before creating new request
    it('should check for existing active cards before issuing new card', async () => {
      await service.issueCard(validDto);

      expect(prismaMock.cardRequest.count).toHaveBeenCalledWith({
        where: {
          documentNumber: '12345678',
          status: { in: ['PENDING', 'ISSUED'] },
        },
      });
    });
  });
});

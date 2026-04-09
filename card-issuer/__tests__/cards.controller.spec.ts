import { Test, TestingModule } from '@nestjs/testing';
import { HttpStatus } from '@nestjs/common';
import { CardsController } from '../src/cards/cards.controller';
import { CardsService } from '../src/cards/cards.service';
import { IssueCardDto, DocumentType, CardType, Currency } from '../src/cards/dto/issue-card.dto';

describe('CardsController', () => {
  let controller: CardsController;
  let serviceMock: jest.Mocked<CardsService>;

  beforeEach(async () => {
    serviceMock = {
      issueCard: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CardsController],
      providers: [{ provide: CardsService, useValue: serviceMock }],
    }).compile();

    controller = module.get<CardsController>(CardsController);
  });

  describe('issue', () => {
    const validDto: IssueCardDto = {
      documentType: DocumentType.DNI,
      documentNumber: '12345678',
      email: 'user@example.com',
      age: 30,
      cardType: CardType.VISA,
      currency: Currency.PEN,
    };

    it('should call cardsService.issueCard with the provided DTO', async () => {
      const expectedResult = {
        requestId: 'req-123',
        status: 'PENDING' as const,
      };
      serviceMock.issueCard.mockResolvedValue(expectedResult);

      const result = await controller.issue(validDto);

      expect(serviceMock.issueCard).toHaveBeenCalledWith(validDto);
      expect(result).toEqual(expectedResult);
    });

    it('should return request ID and PENDING status', async () => {
      const expectedResult = {
        requestId: 'req-456',
        status: 'PENDING' as const,
      };
      serviceMock.issueCard.mockResolvedValue(expectedResult);

      const result = await controller.issue(validDto);

      expect(result.status).toBe('PENDING');
      expect(result.requestId).toBeDefined();
    });

    it('should propagate service errors to the caller', async () => {
      serviceMock.issueCard.mockRejectedValue(new Error('Service error'));

      await expect(controller.issue(validDto)).rejects.toThrow('Service error');
    });

    it('should handle different currencies (USD)', async () => {
      const dtoWithUsd = { ...validDto, currency: Currency.USD };
      const expectedResult = {
        requestId: 'req-789',
        status: 'PENDING' as const,
      };
      serviceMock.issueCard.mockResolvedValue(expectedResult);

      const result = await controller.issue(dtoWithUsd);

      expect(serviceMock.issueCard).toHaveBeenCalledWith(
        expect.objectContaining({ currency: Currency.USD }),
      );
      expect(result.requestId).toBeDefined();
    });

    it('should accept different ages within valid range', async () => {
      const dtoAge18 = { ...validDto, age: 18 };
      const expectedResult = {
        requestId: 'req-999',
        status: 'PENDING' as const,
      };
      serviceMock.issueCard.mockResolvedValue(expectedResult);

      const result = await controller.issue(dtoAge18);

      expect(serviceMock.issueCard).toHaveBeenCalledWith(
        expect.objectContaining({ age: 18 }),
      );
      expect(result).toBeDefined();
    });
  });
});

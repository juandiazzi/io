import { validate } from 'class-validator';
import { plainToClass } from 'class-transformer';
import { IssueCardDto, DocumentType, CardType, Currency } from '../src/cards/dto/issue-card.dto';

describe('IssueCardDto', () => {
  it('should validate a correct DTO', async () => {
    const dto = plainToClass(IssueCardDto, {
      documentType: DocumentType.DNI,
      documentNumber: '12345678',
      email: 'user@example.com',
      age: 30,
      cardType: CardType.VISA,
      currency: Currency.PEN,
    });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('should reject invalid email format', async () => {
    const dto = plainToClass(IssueCardDto, {
      documentType: DocumentType.DNI,
      documentNumber: '12345678',
      email: 'invalid-email',
      age: 30,
      cardType: CardType.VISA,
      currency: Currency.PEN,
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].property).toBe('email');
  });

  it('should reject document number not exactly 8 digits', async () => {
    const dto = plainToClass(IssueCardDto, {
      documentType: DocumentType.DNI,
      documentNumber: '1234567', // 7 digits
      email: 'user@example.com',
      age: 30,
      cardType: CardType.VISA,
      currency: Currency.PEN,
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should reject age less than 18', async () => {
    const dto = plainToClass(IssueCardDto, {
      documentType: DocumentType.DNI,
      documentNumber: '12345678',
      email: 'user@example.com',
      age: 17,
      cardType: CardType.VISA,
      currency: Currency.PEN,
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should reject age greater than 120', async () => {
    const dto = plainToClass(IssueCardDto, {
      documentType: DocumentType.DNI,
      documentNumber: '12345678',
      email: 'user@example.com',
      age: 121,
      cardType: CardType.VISA,
      currency: Currency.PEN,
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});

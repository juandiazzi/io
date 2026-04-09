import {
  IsEmail,
  IsEnum,
  IsInt,
  IsBoolean,
  IsOptional,
  Matches,
  Max,
  Min,
} from 'class-validator';

export enum DocumentType {
  DNI = 'DNI',
}

export enum CardType {
  VISA = 'VISA',
}

export enum Currency {
  PEN = 'PEN',
  USD = 'USD',
}

export class IssueCardDto {
  @IsEnum(DocumentType, { message: 'documentType must be DNI' })
  documentType!: DocumentType;

  @Matches(/^\d{8}$/, { message: 'documentNumber must be exactly 8 digits' })
  documentNumber!: string;

  @IsEmail({}, { message: 'Invalid email format' })
  email!: string;

  @IsInt()
  @Min(18, { message: 'Minimum age is 18' })
  @Max(120, { message: 'Maximum age is 120' })
  age!: number;

  @IsEnum(CardType, { message: 'cardType must be VISA' })
  cardType!: CardType;

  @IsEnum(Currency, { message: 'currency must be PEN or USD' })
  currency!: Currency;

  @IsBoolean()
  @IsOptional()
  forceError?: boolean;
}

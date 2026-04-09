export type DocumentType = 'DNI';
export type CardType = 'VISA';
export type Currency = 'PEN' | 'USD';
export type CardStatus = 'PENDING' | 'ISSUED' | 'FAILED';

export interface CardRequestedEventData {
  requestId: string;
  documentType: string;
  documentNumber: string;
  email: string;
  age: number;
  cardType: string;
  currency: string;
  status: 'PENDING';
  forceError: boolean;
}

export interface CloudEvent<T = unknown> {
  specversion: '1.0';
  id: number;
  source: string;
  type: string;
  time: string;
  datacontenttype: 'application/json';
  data: T;
}

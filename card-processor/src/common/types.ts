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

export interface CardIssuedEventData {
  requestId: string;
  documentType: string;
  documentNumber: string;
  email: string;
  age: number;
  cardType: string;
  currency: string;
  status: 'ISSUED';
  card: {
    id: string;
    number: string;
    expiryDate: string;
    cvv: string;
  };
}

export interface CardDlqEventData {
  requestId: string;
  attempts: number;
  error: { message: string };
  originalPayload: CardRequestedEventData;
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

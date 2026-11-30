/** Status persistido pela aplicação, separado dos status brutos do Pagsmile. */
export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'canceled'
  | 'refunded';

export type PagsmileTradeStatus =
  | 'PROCESSING'
  | 'SUCCESS'
  | 'CANCEL'
  | 'RISK_CONTROLLING'
  | 'DISPUTE'
  | 'REFUSED'
  | 'REFUNDED'
  | 'CHARGEBACK'
  | 'CHARGEBACK_REVERSED';

export interface GatewayCustomer {
  name: string;
  email: string;
  phone?: string;
  documentType: 'CPF' | 'CNPJ';
  /** O nome do campo do número será confirmado na primeira chamada real. */
  documentNumber: string;
}

export interface CreateGatewayPaymentInput {
  amountCents: number;
  outTradeNo: string;
  notifyUrl: string;
  subject: string;
  content: string;
  buyerId: string;
  customer: GatewayCustomer;
  timestamp?: Date;
  simulationStatus?: PagsmileTradeStatus;
}

export interface QueryGatewayPaymentInput {
  outTradeNo?: string;
  tradeNo?: string;
}

export interface GatewayPayment {
  tradeNo: string;
  outTradeNo: string;
  amountCents: number;
  currency: 'BRL';
  method: 'PIX';
  gatewayStatus: PagsmileTradeStatus;
  status: PaymentStatus;
  qrCode?: string;
  simulated: boolean;
}

export interface PagsmileWebhookEvent {
  tradeNo: string;
  outTradeNo: string;
  appId: string;
  tradeStatus: PagsmileTradeStatus;
  amount: string;
  method: 'PIX';
  currency: 'BRL';
  timestamp: string;
}

export interface GatewayClient {
  createPayment(input: CreateGatewayPaymentInput): Promise<GatewayPayment>;
  queryPayment(input: QueryGatewayPaymentInput): Promise<GatewayPayment>;
}

export function reaisStringFromCents(amountCents: number): string {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    throw new Error('amountCents deve ser um inteiro positivo');
  }

  const reais = Math.floor(amountCents / 100);
  const centavos = String(amountCents % 100).padStart(2, '0');
  return `${reais}.${centavos}`;
}

export function mapPagsmileStatus(
  gatewayStatus: PagsmileTradeStatus,
  currentStatus: PaymentStatus = 'pending',
): PaymentStatus {
  switch (gatewayStatus) {
    case 'PROCESSING':
      return currentStatus === 'pending' ? 'pending' : currentStatus;
    case 'SUCCESS':
      return currentStatus === 'pending' || currentStatus === 'paid'
        ? 'paid'
        : currentStatus;
    case 'CANCEL':
      return currentStatus === 'pending' ? 'canceled' : currentStatus;
    case 'REFUSED':
      return currentStatus === 'pending' ? 'failed' : currentStatus;
    case 'REFUNDED':
      return currentStatus === 'paid' || currentStatus === 'refunded'
        ? 'refunded'
        : currentStatus;
    case 'RISK_CONTROLLING':
    case 'DISPUTE':
    case 'CHARGEBACK':
    case 'CHARGEBACK_REVERSED':
      return currentStatus;
  }
}

export function formatPagsmileTimestamp(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

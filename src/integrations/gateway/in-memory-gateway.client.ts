import {
  CreateGatewayPaymentInput,
  GatewayClient,
  GatewayPayment,
  mapPagsmileStatus,
  PagsmileTradeStatus,
  QueryGatewayPaymentInput,
  reaisStringFromCents,
} from './gateway-client';

/** Fake determinístico para testes, sem rede e sem persistência. */
export class InMemoryGatewayClient implements GatewayClient {
  private readonly payments = new Map<string, GatewayPayment>();
  private nextId = 1;

  async createPayment(input: CreateGatewayPaymentInput): Promise<GatewayPayment> {
    const tradeNo = `fake_trade_${String(this.nextId).padStart(6, '0')}`;
    this.nextId += 1;
    const gatewayStatus = input.simulationStatus ?? 'PROCESSING';

    // A conversão é executada aqui para manter o fake alinhado ao contrato.
    reaisStringFromCents(input.amountCents);

    const payment: GatewayPayment = {
      tradeNo,
      outTradeNo: input.outTradeNo,
      amountCents: input.amountCents,
      currency: 'BRL',
      method: 'PIX',
      gatewayStatus,
      status: mapPagsmileStatus(gatewayStatus),
      qrCode: `FAKE-PIX-${tradeNo}`,
      simulated: true,
    };

    this.payments.set(input.outTradeNo, payment);
    return payment;
  }

  async queryPayment(input: QueryGatewayPaymentInput): Promise<GatewayPayment> {
    const payment = [...this.payments.values()].find(
      (candidate) =>
        candidate.outTradeNo === input.outTradeNo ||
        candidate.tradeNo === input.tradeNo,
    );

    if (!payment) {
      throw new Error('Pagamento fake não encontrado');
    }

    return payment;
  }

  /** Simula um IPN recebido, sem fingir que o gateway enviou uma requisição. */
  applySimulatedWebhook(
    outTradeNo: string,
    gatewayStatus: PagsmileTradeStatus,
  ): GatewayPayment {
    const payment = this.payments.get(outTradeNo);
    if (!payment) {
      throw new Error('Pagamento fake não encontrado');
    }

    const updatedPayment: GatewayPayment = {
      ...payment,
      gatewayStatus,
      status: mapPagsmileStatus(gatewayStatus, payment.status),
    };
    this.payments.set(outTradeNo, updatedPayment);
    return updatedPayment;
  }
}

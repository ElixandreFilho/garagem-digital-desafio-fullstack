# Contrato do gateway Pagsmile

Fonte: documentação do Pagsmile (`docs.pagsmile.com`). O formato deverá ser
confirmado na primeira chamada real da etapa 6. Até lá, não haverá chamadas HTTP
no projeto.

## Ambiente e autenticação

- Base URL: `GATEWAY_BASE_URL`
- Ambiente de teste: `https://gateway-test.pagsmile.com`
- Criação: `POST /trade/pay`
- Consulta: `POST /trade/query`
- Header: `Authorization: Basic base64(app_id:security_key)`
- Variáveis locais: `PAGSMILE_APP_ID` e `PAGSMILE_SECURITY_KEY`
- As credenciais ficam somente no `.env` ou nas variáveis do deploy.

## Criar pagamento Pix

O body usa os seguintes campos:

```text
app_id
method = "PIX"
out_trade_no = ID do pedido, com no máximo 64 caracteres
notify_url = URL pública obrigatória
timestamp = yyyy-MM-dd HH:mm:ss
subject = máximo 128 caracteres
content = máximo 255 caracteres
order_amount = string em reais, entre 0.1 e 50000
order_currency = "BRL"
buyer_id
customer.name
customer.email
customer.phone (opcional)
customer.identify.type = CPF ou CNPJ
customer.identify.<campo do documento> (nome exato a confirmar)
```

Internamente, valores permanecem como centavos inteiros. A conversão para uma
string com duas casas decimais acontece somente no `PagsmileClient`, por meio
de uma função única e testada.

O sucesso é indicado por `code = "10000"`. A resposta contém `trade_no`,
`out_trade_no`, `trade_status` (por exemplo, `PROCESSING`) e o código Pix. O
nome exato do campo do código Pix (`qr_code`, conforme a documentação recebida)
será confirmado na primeira chamada real. A interface interna usa `qrCode`.

O código Pix deve ser exibido com botão de copiar e aviso de que é um código de
teste quando o sandbox não permitir seu pagamento real.

## Consulta

`POST /trade/query` recebe `out_trade_no` ou `trade_no` e retorna
`trade_status`. O PostgreSQL da Garagem Digital continua sendo a fonte da
verdade; a consulta externa é apenas informação auxiliar. Uma resposta externa
não pode fazer um pagamento terminal regredir para `pending`.

## Status

| Pagsmile | Aplicação | Tratamento |
| --- | --- | --- |
| `PROCESSING` | `pending` | Pagamento ainda aberto |
| `SUCCESS` | `paid` | Pagamento aprovado |
| `CANCEL` | `canceled` | Cancelamento |
| `REFUSED` | `failed` | Recusa |
| `REFUNDED` | `refunded` | Estorno |
| `RISK_CONTROLLING` | status atual | Registrar evento, sem regredir |
| `DISPUTE` | status atual | Registrar evento, sem regredir |
| `CHARGEBACK` | status atual | Registrar evento, sem regredir |
| `CHARGEBACK_REVERSED` | status atual | Registrar evento, sem regredir |

Estados terminais não regridem. A política de negócio para disputa, análise de
risco e chargeback ainda precisa ser definida antes da implementação da etapa 6.

## IPN (webhook do Pagsmile)

O Pagsmile envia `POST` JSON para `notify_url` com:

```text
trade_no
out_trade_no
app_id
trade_status
amount
method
currency
timestamp
```

O header `Pagsmile-Signature` tem o formato:

```text
t=<timestamp>,v2=<HMAC-SHA256 do corpo>
```

A assinatura usa `PAGSMILE_SECURITY_KEY`. O endpoint interno será
`POST /webhooks/pagsmile` e deverá validar a assinatura com comparação
timing-safe, tolerância de timestamp e corpo bruto antes de confiar no evento.
A idempotência será por `(trade_no, trade_status)` em `payment_events`.
O formato exato da resposta de confirmação ainda deve ser confirmado na
documentação antes da integração.

## Idempotência, retries e simulação

- Antes de criar, verificar se o pedido já possui pagamento.
- Não fazer retry automático no POST de criação.
- Consultas e respostas 429/5xx poderão usar retry com backoff.
- Timeout de 10 segundos.
- Se o sandbox não permitir pagar o Pix, `npm run simulate:webhook` enviará
  eventos assinados no formato do Pagsmile, deixando claro que é simulação.
- Os testes do client usarão `fetch` mockado; os testes do webhook cobrirão
  assinatura inválida, evento duplicado e transição inválida.

## Impacto na modelagem

Será necessário revisar a migration de pagamentos para incluir `refunded` nos
status internos, caso exista uma restrição CHECK ou enum. Também será necessário
representar a idempotência de IPN por `(trade_no, trade_status)` em
`payment_events`, preferencialmente com colunas próprias e índice UNIQUE
composto. A antiga ideia de `gateway_event_id` único isolado não representa
este contrato. Nenhuma migration foi criada ou alterada nesta etapa.

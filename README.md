# Garagem Digital

Loja virtual de motos, carros e peças, desenvolvida como desafio técnico para
uma aplicação full stack simples, segura e fácil de explicar.

## Status

O projeto está no início da **Etapa 2 — Setup**. Este README será ampliado nas
próximas etapas com as instruções completas de execução, API, testes,
arquitetura, segurança e deploy.

## Objetivo

Construir um catálogo de produtos com carrinho, pedidos, autenticação,
histórico de transações e integração de pagamentos em ambiente sandbox.

A integração com o gateway Pagsmile será implementada somente na Etapa 6,
depois da confirmação do contrato na primeira chamada real ao sandbox. Até lá, o projeto
usará apenas uma interface `GatewayClient` e um fake em memória para testes.

## Tecnologias planejadas

- Node.js 20+, Express e TypeScript strict
- EJS, HTML5, CSS3 e JavaScript vanilla
- PostgreSQL, `pg` e `node-pg-migrate`
- Firebase Authentication Emulator em desenvolvimento e testes
- Zod, Vitest, Supertest e Pino
- Docker Compose, GitHub Actions e OpenAPI

## Etapas

1. Planejamento
2. Setup
3. Banco, seed, produtos e catálogo
4. Autenticação Firebase
5. Carrinho e pedidos
6. Integração com o gateway
7. Webhook, idempotência e histórico
8. Testes automatizados
9. Revisão de segurança
10. Documentação
11. Deploy e checklist final

## Segurança

Arquivos `.env`, logs, artefatos de build e chaves de service account não devem
ser versionados. O arquivo `.env.example` conterá somente nomes e descrições de
variáveis; valores reais serão preenchidos localmente pelo desenvolvedor.

## Decisões já definidas para a Etapa 6

O contrato conhecido do gateway Pagsmile está em [docs/GATEWAY_CONTRACT.md](docs/GATEWAY_CONTRACT.md).
O Pagsmile usa um ambiente de teste com Pix e envia IPNs para a `notify_url`.
A aplicação tratará o PostgreSQL como fonte da verdade e validará os eventos
recebidos em `POST /webhooks/pagsmile`.

Os valores monetários continuarão em centavos no banco. A conversão para a
string em reais ficará isolada no `PagsmileClient`. A migration de pagamentos
precisará incluir `refunded` se houver CHECK ou enum de status. A tabela
`payment_events` precisará de idempotência por `(trade_no, trade_status)`,
preferencialmente com índice UNIQUE composto; nenhuma migration foi alterada
ainda.

## Uso de Inteligência Artificial

Esta seção será preenchida honestamente ao final do projeto. O template deverá
registrar:

1. Quais ferramentas foram usadas;
2. Em quais etapas foram usadas;
3. Quais partes tiveram ajuda de IA;
4. Qual foi a finalidade do uso;
5. Como o código foi revisado, validado e testado.

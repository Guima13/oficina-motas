# Oficina de Motas — Plataforma de microserviços

Projeto final da UC **Serviços e Interfaces para a Cloud** (LTDW, ESMAD 2026/2027) — Grupo 10:
André Lemos, José Guimarães, Rodrigo Ferreira.

Plataforma para uma oficina de motas: os clientes registam as suas motas, marcam revisões e
reparações, aprovam orçamentos e recebem notificações; os mecânicos gerem marcações, orçamentos
e o stock de peças.

![Arquitetura](docs/arquitetura.svg)

## Serviços

| Serviço | Responsabilidade | Tecnologia | Base de dados | Caminho no gateway |
|---|---|---|---|---|
| gateway | Ponto único de entrada, encaminhamento e balanceamento | NGINX | — | `:8080` |
| auth-service | Registo, login (JWT), perfis e utilizadores | Node.js + Express | MongoDB | `/api/auth` |
| motas-service | Motas, histórico e GraphQL (ficha da mota) | Node.js + Express + Apollo | MongoDB | `/api/motas`, `/graphql` |
| marcacoes-service | Marcações de revisões e reparações | Node.js + Express | MongoDB | `/api/marcacoes` |
| oficina-service | Orçamentos, peças e stock | Python + FastAPI | MongoDB | `/api/oficina` |
| notificacoes-service | Notificações criadas a partir de eventos | Node.js + Express | MongoDB | `/api/notificacoes` |

Cada serviço tem a sua base de dados e só comunica com os outros pela API ou por eventos (RabbitMQ).

## Requisitos

Docker Desktop (ou Docker Engine com Compose V2), com cerca de 3 GB de memória livre para a versão Swarm.
Para os testes automáticos é preciso também o Node.js 22.

Se uma das duas versões abaixo já estiver a correr, é preciso pará-la antes de iniciar a outra, porque usam a mesma porta (8080).

## Executar em desenvolvimento

Uma instância de cada componente:

```bash
docker compose up --build -d
docker compose ps
curl http://127.0.0.1:8080/api/auth/health
```

Parar: `docker compose down` (com `-v` apaga também os dados).

## Executar no Docker Swarm

Duas réplicas do gateway e de cada serviço, e MongoDB e RabbitMQ com três nós cada:

```bash
docker compose -f stack.yaml build
docker swarm init                                # só na primeira vez
docker stack deploy -c stack.yaml oficina
docker service ls                                # esperar até todos estarem completos (1/1 ou 2/2)
```

O primeiro arranque demora um a dois minutos. O aviso `Ignoring unsupported options: build` é normal: as imagens já foram construídas no primeiro comando.

Parar: `docker stack rm oficina`. Os dados ficam nos volumes.

## Utilizar

- **Administrador inicial:** `admin@oficina.pt` / `admin1234`
- **Swagger:** http://127.0.0.1:8080/api/auth/docs/ · [motas](http://127.0.0.1:8080/api/motas/docs/) · [marcacoes](http://127.0.0.1:8080/api/marcacoes/docs/) · [oficina](http://127.0.0.1:8080/api/oficina/docs) · [notificacoes](http://127.0.0.1:8080/api/notificacoes/docs/). Fazer o login em auth, copiar o `access_token` e colá-lo em **Authorize**. A página do oficina-service precisa de internet.
- **GraphQL:** `POST http://127.0.0.1:8080/graphql`, com o token
- **Postman:** importar `postman/oficina-motas.postman_collection.json` e correr a coleção
- **RabbitMQ (só em desenvolvimento):** http://127.0.0.1:15672, `oficina` / `oficina`

O segredo do JWT e a conta inicial podem ser mudados com as variáveis `JWT_SECRET`, `ADMIN_EMAIL` e `ADMIN_PASSWORD`, definidas antes de arrancar. Os valores por omissão servem só para demonstração.

## Testes

Com a aplicação a correr:

```bash
node --test tests/e2e.test.js
```

## Demonstração

Com a versão Swarm a correr. Os comandos são iguais no PowerShell e no Bash.

```bash
# Escalar e ver as réplicas
docker service scale oficina_motas-service=4
docker service ps oficina_motas-service
docker service scale oficina_motas-service=2

# Falha de uma réplica: apagar um contentor. Os pedidos continuam e o Swarm cria outro.
docker ps --filter name=oficina_motas-service
docker rm -f ID_DO_CONTENTOR

# Falha de um nó do MongoDB
docker service scale oficina_mongo1=0
docker service scale oficina_mongo1=1

# Notificações em baixo: criar uma marcação entretanto. A notificação aparece quando o serviço volta.
docker service scale oficina_notificacoes-service=0
docker service scale oficina_notificacoes-service=2

# Orçamentos em baixo: a ficha GraphQL vem com orcamentos a null e o resto preenchido
docker service scale oficina_oficina-service=0
docker service scale oficina_oficina-service=2

# Logs
docker service logs -f oficina_marcacoes-service
```

Para seguir um pedido, copiar o cabeçalho `X-Request-Id` da resposta e procurá-lo nos logs dos vários serviços.

## Estrutura

```
oficina-motas/
├── compose.yaml            # desenvolvimento
├── stack.yaml              # Docker Swarm, com réplicas
├── gateway/                # NGINX
├── services/
│   ├── auth-service/       # src/{routes,controllers,services,models,middleware}
│   ├── motas-service/      # + src/graphql
│   ├── marcacoes-service/
│   ├── notificacoes-service/
│   └── oficina-service/    # Python: app/{routes,controllers,services,models}
├── infra/                  # imagem do RabbitMQ (cluster)
├── postman/                # coleção Postman
├── tests/                  # testes de ponta a ponta
└── docs/                   # diagramas
```

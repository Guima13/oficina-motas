# Oficina de Motas — Plataforma de microserviços

Projeto final da UC **Serviços e Interfaces para a Cloud** (LTDW, ESMAD 2026/2027) — Grupo 10:
André Lemos, José Guimarães, Rodrigo Ferreira.

Plataforma para uma oficina de motas: os clientes registam as suas motas, marcam revisões e
reparações, aprovam orçamentos e recebem notificações; os mecânicos gerem marcações, orçamentos
e o stock de peças.

## Serviços

| Serviço | Responsabilidade | Tecnologia | Base de dados | Porta interna |
|---|---|---|---|---|
| gateway | Ponto único de entrada, encaminhamento e balanceamento | NGINX | — | 80 (8080 no host) |
| auth-service | Registo, login (JWT), perfis | Node.js + Express | MongoDB | 3001 |
| motas-service | Motas, histórico, API GraphQL (ficha da mota) | Node.js + Express + Apollo | MongoDB | 3002 |
| marcacoes-service | Marcações de revisões e reparações | Node.js + Express | MongoDB | 3003 |
| oficina-service | Orçamentos, peças e stock | Python + FastAPI | PostgreSQL | 3004 |
| notificacoes-service | Notificações a partir de eventos | Node.js + Express | MongoDB | 3005 |
| rabbitmq | Mensagens assíncronas entre serviços | RabbitMQ | — | 5672 / 15672 |

Cada serviço tem a sua própria base de dados (*database per service*) e só comunica com os outros
através das APIs ou de eventos.

## Estrutura

```
oficina-motas/
├── compose.yaml            # Compose (dev) e stack do Docker Swarm
├── gateway/                # NGINX (API Gateway)
├── services/
│   ├── auth-service/       # src/{routes,controllers,services,models,middleware}
│   ├── motas-service/      # + src/graphql
│   ├── marcacoes-service/
│   ├── notificacoes-service/
│   └── oficina-service/    # Python: app/{routes,controllers,services,models}
├── postman/                # Coleção Postman
└── docs/                   # Relatórios e diagramas
```

## Executar (desenvolvimento)

Requisitos: Docker Desktop (ou Docker Engine) com Compose V2.

```bash
docker compose up --build -d
docker compose ps            # todos os serviços devem ficar "healthy"
curl http://127.0.0.1:8080/health
```

## Executar no Docker Swarm

```bash
docker swarm init
docker stack deploy -c compose.yaml oficina
docker service ls
docker service scale oficina_marcacoes-service=4   # escalar um serviço
```

## Estado

1.º ponto de situação: domínio, operações, arquitetura e estrutura do repositório definidos.
Os serviços têm por agora apenas o endpoint `/health`; as APIs REST, GraphQL, JWT e eventos
são implementados nas próximas fases.

// Testes de ponta a ponta: fazem pedidos reais ao gateway, com a aplicação a correr.
//   node --test tests/e2e.test.js        (BASE_URL=http://127.0.0.1:8080 por omissão)
import assert from "node:assert/strict";
import { before, test } from "node:test";

const BASE = process.env.BASE_URL || "http://127.0.0.1:8080";
const sufixo = Date.now().toString(36);
const aleatorio = () => Math.random().toString(36).slice(2, 4).toUpperCase().padEnd(2, "0");
const matricula = () => `${aleatorio()}-${aleatorio()}-${aleatorio()}`;

async function api(metodo, caminho, { token, corpo } = {}) {
  const resposta = await fetch(BASE + caminho, {
    method: metodo,
    headers: { "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) },
    body: corpo && JSON.stringify(corpo),
  });
  const texto = await resposta.text();
  return { status: resposta.status, dados: texto ? JSON.parse(texto) : null };
}

const entrar = async (email, password) => (await api("POST", "/api/auth/login", { corpo: { email, password } })).dados.access_token;

async function novoCliente(nome) {
  const email = `${nome}-${sufixo}@teste.pt`;
  const { status, dados } = await api("POST", "/api/auth/registo", { corpo: { nome, email, password: "segredo123", papel: "admin" } });
  assert.equal(status, 201);
  return { id: dados.id, papel: dados.papel, email, token: await entrar(email, "segredo123") };
}

// Procura a primeira hora livre nos próximos dias
async function horaLivre(token) {
  for (let d = 1; d < 90; d++) {
    const dia = new Date(Date.now() + d * 86_400_000).toISOString().slice(0, 10);
    const { dados } = await api("GET", `/api/marcacoes/disponibilidade?dia=${dia}`, { token });
    if (dados.horas.length) return dados.horas[0];
  }
  throw new Error("sem horas livres");
}

// As notificações chegam por eventos, por isso é preciso esperar um pouco
async function esperarNotificacao(token, tipo) {
  for (let i = 0; i < 40; i++) {
    const { dados } = await api("GET", "/api/notificacoes", { token });
    const encontrada = dados.find?.((n) => n.tipo === tipo);
    if (encontrada) return encontrada;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`a notificação ${tipo} não chegou`);
}

let admin, mecanico, ana, rui, mota;

before(async () => {
  admin = await entrar(process.env.ADMIN_EMAIL || "admin@oficina.pt", process.env.ADMIN_PASSWORD || "admin1234");
  const email = `mecanico-${sufixo}@teste.pt`;
  await api("POST", "/api/auth/utilizadores", { token: admin, corpo: { nome: "Mecânico", email, password: "mecanico123", papel: "mecanico" } });
  mecanico = await entrar(email, "mecanico123");
  ana = await novoCliente("ana");
  rui = await novoCliente("rui");
  mota = (await api("POST", "/api/motas", { token: ana.token, corpo: { matricula: matricula(), marca: "Honda", modelo: "CB500F", ano: 2021, quilometros: 12000 } })).dados;
});

test("autenticação: papéis, credenciais e token", async () => {
  assert.equal(ana.papel, "cliente", "o registo público não pode escolher o papel");
  assert.equal((await api("POST", "/api/auth/login", { corpo: { email: ana.email, password: "errada123" } })).status, 401);
  assert.equal((await api("POST", "/api/auth/registo", { corpo: { nome: "x", email: ana.email, password: "segredo123" } })).status, 409);
  assert.equal((await api("GET", "/api/motas")).status, 401);
  assert.equal((await fetch(`${BASE}/api/motas`)).headers.get("www-authenticate"), "Bearer");
  assert.equal((await api("GET", "/api/oficina/pecas", { token: "abc" })).status, 401);
  assert.equal((await api("GET", "/api/auth/utilizadores", { token: ana.token })).status, 403);
  assert.equal((await api("GET", "/api/auth/perfil", { token: ana.token })).dados.passwordHash, undefined);
});

test("motas: CRUD e isolamento entre clientes", async () => {
  const criada = await api("POST", "/api/motas", { token: rui.token, corpo: { matricula: matricula(), marca: "Yamaha", modelo: "MT-07" } });
  assert.equal(criada.status, 201);
  const caminho = `/api/motas/${criada.dados.id}`;
  const parcial = (await api("PATCH", caminho, { token: rui.token, corpo: { quilometros: 500 } })).dados;
  assert.deepEqual([parcial.quilometros, parcial.marca], [500, "Yamaha"], "o PATCH só muda o que é enviado");
  assert.equal((await api("PUT", caminho, { token: rui.token, corpo: { quilometros: 500 } })).status, 422, "o PUT precisa dos dados todos");
  assert.equal((await api("GET", caminho, { token: ana.token })).status, 403, "a Ana não vê a mota do Rui");
  assert.equal((await api("POST", `${caminho}/historico`, { token: rui.token, corpo: { descricao: "x" } })).status, 403);
  assert.equal((await api("POST", `${caminho}/historico`, { token: mecanico, corpo: { descricao: "Óleo", quilometros: 900 } })).dados.quilometros, 900);
  assert.equal((await api("POST", "/api/motas", { token: rui.token, corpo: { matricula: "errada", marca: "x", modelo: "y" } })).status, 422);
  assert.equal((await api("DELETE", caminho, { token: rui.token })).status, 204);
  assert.equal((await api("GET", caminho, { token: rui.token })).status, 404);
});

test("marcações: horário, hora ocupada e mota de outro cliente", async () => {
  const data = await horaLivre(ana.token);
  const corpo = { motaId: mota.id, tipo: "REVISAO", data };
  assert.equal((await api("POST", "/api/marcacoes", { token: rui.token, corpo })).status, 403, "a mota não é do Rui");
  assert.equal((await api("POST", "/api/marcacoes", { token: ana.token, corpo: { ...corpo, data: "2020-01-06T10:00:00Z" } })).status, 422);
  assert.equal((await api("POST", "/api/marcacoes", { token: ana.token, corpo: { ...corpo, data: "2030-01-06T10:00:00Z" } })).status, 422, "é domingo");

  // Cinco pedidos ao mesmo tempo para a mesma hora: só um pode ficar com ela
  const respostas = await Promise.all(Array.from({ length: 5 }, () => api("POST", "/api/marcacoes", { token: ana.token, corpo })));
  assert.deepEqual(respostas.map((r) => r.status).sort(), [201, 409, 409, 409, 409]);

  const caminho = `/api/marcacoes/${respostas.find((r) => r.status === 201).dados.id}`;
  assert.equal((await api("PATCH", caminho, { token: ana.token, corpo: { estado: "CONFIRMADA" } })).status, 403);
  assert.equal((await api("PATCH", caminho, { token: mecanico, corpo: { estado: "CONCLUIDA" } })).status, 409);
  assert.equal((await api("PATCH", caminho, { token: ana.token, corpo: { estado: "CANCELADA" } })).status, 200);
  assert.equal((await api("POST", "/api/marcacoes", { token: ana.token, corpo })).status, 201, "ao cancelar, a hora fica livre");
});

test("fluxo completo: marcação, orçamento, stock, notificações e ficha GraphQL", async () => {
  const data = await horaLivre(ana.token);
  const marcacao = (await api("POST", "/api/marcacoes", { token: ana.token, corpo: { motaId: mota.id, tipo: "REPARACAO", data, descricao: "Travões" } })).dados;
  await esperarNotificacao(ana.token, "marcacao.criada");
  await api("PATCH", `/api/marcacoes/${marcacao.id}`, { token: mecanico, corpo: { estado: "CONFIRMADA" } });
  await esperarNotificacao(ana.token, "marcacao.confirmada");

  const peca = (await api("POST", "/api/oficina/pecas", { token: admin, corpo: { referencia: `PAST-${sufixo}`, nome: "Pastilhas de travão", preco: 24.9, stock: 3, stockMinimo: 2 } })).dados;
  const corpo = { marcacaoId: marcacao.id, maoDeObra: 30, pecas: [{ pecaId: peca.id, quantidade: 2 }] };
  assert.equal((await api("POST", "/api/oficina/orcamentos", { token: ana.token, corpo })).status, 403);
  const orcamento = (await api("POST", "/api/oficina/orcamentos", { token: mecanico, corpo })).dados;
  assert.equal(orcamento.total, 79.8);
  const segundo = (await api("POST", "/api/oficina/orcamentos", { token: mecanico, corpo })).dados;
  await esperarNotificacao(ana.token, "orcamento.criado");

  const caminho = `/api/oficina/orcamentos/${orcamento.id}`;
  assert.equal((await api("PATCH", caminho, { token: rui.token, corpo: { estado: "ACEITE" } })).status, 403);
  // Dois cliques em "aceitar" ao mesmo tempo só descontam o stock uma vez
  const aceites = await Promise.all([1, 2, 3].map(() => api("PATCH", caminho, { token: ana.token, corpo: { estado: "ACEITE" } })));
  assert.deepEqual(aceites.map((r) => r.status).sort(), [200, 409, 409]);
  assert.equal((await api("GET", `/api/oficina/pecas/${peca.id}`, { token: admin })).dados.stock, 1);
  assert.equal((await api("PATCH", `/api/oficina/orcamentos/${segundo.id}`, { token: ana.token, corpo: { estado: "ACEITE" } })).dados.code, "SEM_STOCK");
  const aviso = await esperarNotificacao(admin, "stock.baixo");
  assert.equal((await api("PATCH", `/api/notificacoes/${aviso.id}`, { token: admin, corpo: { lida: true } })).dados.lida, true);

  await api("PATCH", `/api/marcacoes/${marcacao.id}`, { token: mecanico, corpo: { estado: "EM_CURSO" } });
  const fim = await api("PATCH", `/api/marcacoes/${marcacao.id}`, { token: mecanico, corpo: { estado: "CONCLUIDA", trabalhoRealizado: "Pastilhas novas" } });
  assert.equal(fim.status, 200);
  await esperarNotificacao(ana.token, "marcacao.concluida");

  const query = "query ($id: ID!) { mota(id: $id) { matricula marcacoes { estado trabalhoRealizado } orcamentos { total estado } } }";
  const ficha = await api("POST", "/graphql", { token: ana.token, corpo: { query, variables: { id: mota.id } } });
  assert.equal(ficha.dados.errors, undefined);
  assert.equal(ficha.dados.data.mota.matricula, mota.matricula);
  assert.ok(ficha.dados.data.mota.marcacoes.some((m) => m.trabalhoRealizado === "Pastilhas novas"));
  assert.deepEqual(ficha.dados.data.mota.orcamentos, [{ total: 79.8, estado: "ACEITE" }, { total: 79.8, estado: "PENDENTE" }]);
  const alheia = await api("POST", "/graphql", { token: rui.token, corpo: { query, variables: { id: mota.id } } });
  assert.equal(alheia.dados.data.mota, null, "o Rui não vê a ficha da mota da Ana");
});

test("documentação Swagger de todos os serviços", async () => {
  for (const s of ["auth", "motas", "marcacoes", "oficina", "notificacoes"]) {
    assert.equal((await api("GET", `/api/${s}/health`)).status, 200);
    assert.ok((await api("GET", `/api/${s}/openapi.json`)).dados.paths["/health"]);
    assert.match(await (await fetch(`${BASE}/api/${s}/docs`)).text(), /swagger/i);
  }
});

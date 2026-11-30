# Modelo de Dados de Objetos — Meu Bolso

> Modelagem orientada a documentos (**MongoDB**). O vocabulário segue o padrão NoSQL: **coleções** (conjunto de documentos), **documentos** (objetos JSON) e relacionamentos por **referência** (guarda-se o `_id` de outro documento) ou **embutido** (o subdocumento é aninhado dentro do documento).
>
> Este documento reflete o modelo **efetivamente implementado** no back-end (Spring Boot + Spring Data MongoDB, pacote `Projeto.MeuBolso.model`). As coleções ainda não implementadas estão listadas à parte, na seção [7. Planejado](#7-planejado-ainda-não-implementado).

## 1. Minimundo (resumo)

O **Meu Bolso** controla a vida financeira de jovens. Cada **usuário** faz login com e-mail e senha e tem um **telefone**. O usuário registra seus **gastos** (classificados por categoria e **vinculados a uma conta ou cartão da carteira**; cada gasto atualiza o saldo da conta ou a fatura do cartão de crédito) e pode definir um **orçamento** mensal (teto de gastos). Gastos que se repetem todo mês são modelados por uma **recorrência**, que gera os lançamentos de forma idempotente. O usuário define **metas** (a reserva é apenas uma meta com nome próprio) e mantém uma **carteira** com seus cartões, contas e dinheiro em espécie. A recuperação de senha usa um **token** temporário cujo hash é guardado com expiração automática (TTL). O **resumo financeiro não é armazenado** — é calculado a partir dos gastos, do orçamento e das metas.

## 2. Visão geral das coleções (implementadas)

| Coleção | Classe | Finalidade |
|---|---|---|
| `usuarios` | `Usuario` | Conta, login, telefone e papel (role). Dono de todos os demais dados. |
| `metas` | `Meta` | Metas (objetivos) e a reserva de emergência (meta do tipo `reserva`, uma por usuário). |
| `carteiras` | `CarteiraUsuario` | Cartões, contas, dinheiro em espécie e movimentações de dinheiro do usuário. |
| `gastos` | `Gasto` | Gastos (saídas) classificados por categoria e carteira. |
| `orcamentos` | `Orcamento` | Teto mensal de gastos; um por usuário. |
| `recorrencias` | `Recorrencia` | Regras de gasto recorrente (repetir todo mês). |
| `tokens_recuperacao` | `TokenRecuperacao` | Token (hash) de recuperação de senha, com expiração via TTL. |
| `receitas` | `Receita` | Receitas (entradas), espelho simétrico dos gastos, classificadas por categoria e carteira. |
| `receitaRecorrencias` | `ReceitaRecorrencia` | Regras de receita recorrente (repetir todo mês), espelho das recorrências de gasto. |
| `transacoes` | `MovimentacaoMeta` | Movimentações (aporte/retirada) das metas; fonte do histórico "Movimentações recentes" do painel de metas. |
| `transferencias` | `Transferencia` | Transferências entre contas do usuário, guardadas para o histórico (saída na origem, entrada no destino). |
| `conquistas` | `Conquista` | Troféu permanente de uma meta concluída; sobrevive à exclusão da meta (guarda cópia dos dados). Alimenta o Pomar. |
| `conversas_whatsapp` | `ConversaWhatsApp` | Estado da conversa do chatbot do WhatsApp (etapa do fluxo e dados já informados), um documento por chat. |
| `preferencias_resumo` | `PreferenciaResumo` | Preferência do resumo semanal por e-mail (ativo, último envio e hash do token de cancelamento), um por usuário. |

> **Não é coleção:** o **Resumo Financeiro** (calculado a partir de gastos, orçamento e metas) e o **extrato** de conta e cartão (derivado dos gastos/receitas por `carteiraId`).

> **Nota:** o detalhamento completo de atributos, relacionamentos e exemplos das seções 3 a 6 foca nas coleções principais; `receitaRecorrencias`, `transferencias`, `conversas_whatsapp` e `preferencias_resumo` seguem os mesmos padrões das suas análogas (`recorrencias`, `gastos`, etc.).

---

## 3. Coleções, atributos e tipos

### 3.1 `usuarios` (`Usuario`)
| Atributo | Tipo | Descrição |
|---|---|---|
| `_id` | ObjectId/String | Identificador único. |
| `nome` | String | Nome do usuário. |
| `email` | String | E-mail **único** (índice único); normalizado em minúsculas; usado no login. |
| `telefone` | String | Telefone do usuário. |
| `senhaHash` | String | Hash BCrypt da senha (LGPD — nunca em texto puro). |
| `role` | String | Papel de acesso; padrão `"USER"`. |

### 3.2 `metas` (`Meta`)
| Atributo | Tipo | Descrição |
|---|---|---|
| `_id` | ObjectId/String | Identificador único. |
| `usuarioId` | String (ref → `usuarios`, **indexado**) | Dono da meta. |
| `nome` | String | Ex.: "Viagem", "Reserva de emergência". |
| `tipo` | String | `"objetivo"` (padrão; documentos sem tipo também são objetivo) ou `"reserva"` (reserva de emergência, **no máximo uma por usuário**). |
| `valorAlvo` | Decimal128 (BigDecimal) | Quanto se quer alcançar. Obrigatório no objetivo; nulo na reserva. |
| `valorAtual` | Decimal128 (BigDecimal) | Quanto já foi acumulado; nasce em zero e só muda por depósito/retirada. |
| `prazo` | Date (LocalDate) | Data-alvo (pode ser nula; sempre nula na reserva). |
| `prioridade` | String | `"alta"`, `"media"` ou `"baixa"` (a reserva é sempre `"alta"`). |
| `criadaEm` | Date (Instant) | Quando a meta foi criada. Pode ser nula em documentos antigos. |
| `concluidaEm` | Date (Instant) | Quando a meta foi concluída (decisão do usuário). Nula enquanto não concluída; limpa de volta a nula se uma retirada deixar o valor abaixo do alvo. |
| `corArvore` | String | Cor da árvore no Pomar/Dashboard: `"rosa"` (padrão), `"branca"`, `"amarela"` ou `"verde"`. Nula = padrão. |
| `investimento` | Boolean | Se o usuário classificou a meta como investimento. Nula = sem escolha. |
| `horizonteMeses` | Integer | Só na reserva: quantos meses ela deve sustentar (3, 6 ou 12; padrão 6). |
| `minimoAutomatico` | Boolean | Só na reserva: `true` = mínimo calculado na consulta a partir dos gastos; `false` = usa `valorMinimo`. |
| `valorMinimo` | Decimal128 (BigDecimal) | Só na reserva com mínimo manual: valor mínimo fixo informado pelo usuário. |
| `custoMensalInformado` | Decimal128 (BigDecimal) | Só na reserva: custo mensal informado pelo usuário, usado quando não há dados para estimar. |

> **Reserva de emergência (RF-03):** não tem valor-alvo, só um **valor mínimo** para os próximos `horizonteMeses`. No modo automático, o mínimo **não é gravado**: o `ReservaService` calcula na consulta a prospecção mês a mês (gastos fixos previstos pelas recorrências ativas + média dos gastos não recorrentes dos 3 últimos meses completos), arredondada para cima na centena. Sem histórico, usa o orçamento do mês, depois só os fixos, depois o `custoMensalInformado`. O `GET /api/metas` devolve também o mínimo efetivo, o nível de alerta (`vazia`, `critica` < 50%, `atencao` < 100%, `protegida`) e quantos meses de gastos o valor guardado cobre. A reserva nunca "conclui".
>
> **Conclusão (RF-02):** atingir o valor-alvo **não** conclui a meta automaticamente — a conclusão é uma ação do usuário (`POST /api/metas/{id}/concluir`), que grava `concluidaEm` e cria a `Conquista` (Pomar). Uma retirada que deixe uma meta concluída abaixo do alvo limpa `concluidaEm` e remove a conquista (o Pomar reflete o estado atual).
>
> **Exclusão com destino do dinheiro:** meta com `valorAtual` > 0 não é apagada sem mais: o cliente escolhe o destino via `DELETE /api/metas/{id}?destino=`. Com `destino=carteira` (e `carteiraId`), o valor volta à conta e é registrado como uma **receita** não contábil (`contabil=false`, não entra em Entradas/Saldo). Com `destino=gasto`, o valor vira um **gasto** na categoria padrão `"Metas"`. Sem `destino` e com saldo, responde 409. A `Conquista` (se houver) é permanente e **não** é apagada na exclusão.

### 3.3 `carteiras` (`CarteiraUsuario`)
| Atributo | Tipo | Descrição |
|---|---|---|
| `_id` | ObjectId/String | Identificador único. |
| `usuarioId` | String (ref → `usuarios`, **único**) | Dono da carteira (uma por usuário). |
| `cartoes` | Array de Objetos (embutido) | Cartões do usuário (estrutura flexível). |
| `contas` | Array de Objetos (embutido) | Contas bancárias (apelido, banco, saldo, posição de destaque). |
| `dinheiroEReservas` | Array de Objetos (embutido) | Dinheiro em espécie, com a contagem por denominação. O nome da lista ficou por compatibilidade; o antigo tipo `reserva` foi removido (a reserva de emergência é uma meta). |
| `movsDinheiro` | Array de Objetos (embutido) | Movimentações do dinheiro em espécie (entradas/saídas). |
| `versao` | Long | Controle de concorrência otimista; começa em 0 e sobe a cada gravação. `PUT` com versão diferente da do banco retorna 409. |

> As quatro listas são salvas como subdocumentos flexíveis (`List<Map<String,Object>>`), espelhando o estado da tela de Carteira no front. **Chaves com ponto:** a contagem de cédulas usa chaves como `"0.5"`; o `MappingMongoConverter` está configurado com `setMapKeyDotReplacement("_DOT_")` para permitir pontos em chaves de mapa.

> **Validação no `PUT`:** `id` obrigatório e único entre todas as listas, `tipo` coerente com a lista (`conta`, `cartao` ou `dinheiro`), `saldo` numérico e no máximo 200 itens por lista (400 se violar).

> **Saldos alterados pelos gastos:** conta (`saldo` diminui), cartão de crédito (`faturaAtual` aumenta) e cartão de débito (`saldo` da conta indicada em `contaId` diminui). Dinheiro em espécie NÃO é alterado: o saldo do dinheiro deriva da `contagem` e só muda pelo modal de cédulas.

### 3.4 `gastos` (`Gasto`)
| Atributo | Tipo | Descrição |
|---|---|---|
| `_id` | ObjectId/String | Identificador único. |
| `usuarioId` | String (ref → `usuarios`, **indexado**) | Dono do gasto. |
| `descricao` | String | Descrição do gasto. |
| `categoria` | String | Categoria do gasto. |
| `carteira` | String | Nome da carteira no lançamento (texto de exibição). |
| `carteiraId` | String (ref lógica → item embutido em `carteiras`) \| null | Id da conta, cartão ou dinheiro usado. Vínculo que ajusta saldo e monta o extrato. Gastos antigos não têm. |
| `data` | String | Data no formato `"AAAA-MM-DD"` (mesmo contrato do front). |
| `valor` | Decimal128 (BigDecimal) | Valor do gasto. |
| `comentario` | String | Comentário livre; padrão `""`. |
| `recorrenciaId` | String (ref → `recorrencias`) \| null | Preenchido quando o gasto nasceu de uma recorrência. |

### 3.5 `orcamentos` (`Orcamento`)
| Atributo | Tipo | Descrição |
|---|---|---|
| `_id` | ObjectId/String | Identificador único. |
| `usuarioId` | String (ref → `usuarios`, **único**) | Dono do orçamento (um por usuário). |
| `valorMensal` | Decimal128 (BigDecimal) | Teto mensal de gastos; padrão zero. |

### 3.6 `recorrencias` (`Recorrencia`)
| Atributo | Tipo | Descrição |
|---|---|---|
| `_id` | ObjectId/String | Identificador único. |
| `usuarioId` | String (ref → `usuarios`, **indexado**) | Dono da recorrência. |
| `descricao` | String | Modelo do lançamento. |
| `categoria` | String | Categoria do gasto gerado. |
| `carteira` | String | Nome da carteira no lançamento (texto de exibição). |
| `carteiraId` | String (ref lógica → item embutido em `carteiras`) \| null | Id da conta, cartão ou dinheiro usado. Vínculo que ajusta saldo e monta o extrato. Gastos antigos não têm. O gasto gerado herda o `carteiraId`. |
| `valor` | Decimal128 (BigDecimal) | Valor do gasto recorrente. |
| `comentario` | String | Comentário; padrão `""`. |
| `diaDoMes` | Int | Dia do mês em que o gasto cai. |
| `ativa` | Boolean | Se a recorrência está ativa; padrão `true`. |
| `ultimoMes` | String | Último mês já lançado (`"AAAA-MM"`); torna a geração idempotente. |

### 3.7 `tokens_recuperacao` (`TokenRecuperacao`)
| Atributo | Tipo | Descrição |
|---|---|---|
| `_id` | ObjectId/String | Identificador único. |
| `usuarioId` | String (ref → `usuarios`, **indexado**) | Dono do token. |
| `tokenHash` | String (**único**) | Hash do token (o valor puro só existe no link do e-mail). |
| `expiraEm` | Date (Instant, **TTL**) | Expiração; índice TTL (`expireAfterSeconds = 0`) faz o MongoDB apagar o documento. |

### 3.8 `receitas` (`Receita`)
Espelho simétrico de `gastos` (entradas em vez de saídas). Mesmos campos de `gastos` (`usuarioId`, `descricao`, `categoria`, `carteira`, `carteiraId`, `data`, `valor`, `comentario`, `recorrenciaId`) e mais um:

| Atributo | Tipo | Descrição |
|---|---|---|
| `contabil` | Boolean \| null | Se a receita entra nos totais de Entradas/Saldo do mês. Receitas normais: `true`/nula. A **devolução** do dinheiro ao excluir uma meta (destino `carteira`) é gravada como receita com `contabil=false`: aparece no extrato da conta, mas **não** é renda nova, então fica fora dos totais. Documentos antigos sem o campo (nulo) contam normalmente. |

### 3.9 `conquistas` (`Conquista`)
Troféu permanente de uma meta concluída, mostrado no Pomar. Gravado uma vez na conclusão e **nunca sobrescrito**; sobrevive à exclusão da meta (por isso guarda uma cópia dos dados, não só a referência).

| Atributo | Tipo | Descrição |
|---|---|---|
| `_id` | String | Determinístico: `usuarioId + ":" + metaId`. Garante no máximo uma conquista por meta. |
| `usuarioId` | String (ref → `usuarios`, **indexado**) | Dono da conquista. |
| `metaId` | String | Meta de origem (pode já não existir mais). |
| `nome` | String | Cópia do nome da meta no momento da conclusão. |
| `valor` | Decimal128 (BigDecimal) | Cópia do valor-alvo da meta. |
| `corArvore` | String | Cópia da cor da árvore. |
| `criadaEm` | Date (Instant) | Cópia da data de criação da meta (pode ser nula). |
| `concluidaEm` | Date (Instant) | Quando a meta foi concluída. |

> A conquista é removida quando a meta é **desconcluída** (retirada abaixo do alvo). Na **exclusão** da meta, a conquista permanece (o troféu sobrevive).

---

## 4. Relacionamentos, cardinalidades e justificativas

| Relacionamento | Cardinalidade | Estratégia | Justificativa |
|---|---|---|---|
| `usuarios` → `metas` | 1 : 0..N | **Referência** (`usuarioId`) | Metas são filtradas por usuário/prioridade/prazo isoladamente. |
| `usuarios` → `carteiras` | 1 : 1 | **Referência** (`usuarioId` único) | Uma carteira por usuário; o conteúdo (cartões/contas/dinheiro) é **embutido** nela. |
| `usuarios` → `gastos` | 1 : 0..N | **Referência** (`usuarioId`) | Gastos crescem indefinidamente; consulta sempre por usuário. |
| `usuarios` → `orcamentos` | 1 : 1 | **Referência** (`usuarioId` único) | Um teto mensal por usuário. |
| `usuarios` → `recorrencias` | 1 : 0..N | **Referência** (`usuarioId`) | Cada regra é consultada e processada isoladamente. |
| `recorrencias` → `gastos` | 1 : 0..N | **Referência** (`recorrenciaId`) | Cada gasto gerado aponta para a regra que o originou. |
| `usuarios` → `receitas` | 1 : 0..N | **Referência** (`usuarioId`) | Entradas crescem indefinidamente; consulta sempre por usuário. |
| `usuarios` → `receitaRecorrencias` | 1 : 0..N | **Referência** (`usuarioId`) | Espelho das recorrências de gasto para entradas. |
| `metas` → `transacoes` | 1 : 0..N | **Referência** (`metaId`) | Cada aporte/retirada da meta é uma movimentação no histórico. |
| `metas` → `conquistas` | 1 : 0..1 | **Referência** (`metaId`, `_id` determinístico) | No máximo uma conquista por meta concluída; sobrevive à exclusão da meta. |
| `usuarios` → `transferencias` | 1 : 0..N | **Referência** (`usuarioId`) | Histórico de transferências entre contas. |
| `usuarios` → `tokens_recuperacao` | 1 : 0..N | **Referência** (`usuarioId`) + **TTL** | Tokens temporários, apagados automaticamente ao expirar. |
| `carteiras` → cartões/contas/dinheiro/movs | 1 : 0..N | **Embutido** | Lidos e salvos sempre juntos, como estado único da tela de Carteira. |
| `gastos`/`receitas`/`recorrencias` → item de `carteiras` | N : 0..1 | **Referência lógica** (`carteiraId`) | O item é embutido, então não há chave estrangeira. O back ignora o ajuste se o item não existir mais. |

### Princípio adotado (embutir vs. referenciar)
- **Embutir** → o conteúdo da `carteira` (cartões, contas, dinheiro/reservas, movimentações de dinheiro), porque é lido e gravado como um bloco único por usuário.
- **Referenciar** → tudo que cresce de forma independente (gastos, metas, recorrências, tokens) ou é único por usuário (orçamento).

### Integridade e consistência com o minimundo
- **Isolamento por usuário:** todo documento carrega `usuarioId`, e o back-end resolve o usuário sempre pelo JWT (`authentication.getName()`), nunca pelo corpo da requisição.
- **Dinheiro:** `BigDecimal` (Decimal128 no MongoDB) em todos os valores monetários, evitando erro de arredondamento.
- **Recorrência idempotente:** `ultimoMes` garante que gerar os lançamentos duas vezes não duplica gastos.
- **Segurança da recuperação:** guarda-se apenas o `tokenHash`; o TTL em `expiraEm` apaga tokens expirados automaticamente.
- **Chaves com ponto:** denominações como `"0.5"` são permitidas via `setMapKeyDotReplacement("_DOT_")`.
- **Resumo financeiro:** calculado em tempo de consulta; **não é persistido**.
- **Saldo derivado dos gastos:** criar, editar e excluir um gasto reaplica ou estorna o efeito na carteira (regras na seção 3.3).
- **Concorrência na carteira:** `versao` impede que uma tela desatualizada sobrescreva dados mais novos.
- **Sem transação entre `gastos` e `carteiras`:** consistência eventual; uma falha entre as duas gravações pode deixar o saldo defasado.

---

## 5. Diagrama do modelo (implementado)

```mermaid
erDiagram
    USUARIOS ||--o{ METAS : "define (0..N)"
    USUARIOS ||--|| CARTEIRAS : "possui (1)"
    USUARIOS ||--o{ GASTOS : "registra (0..N)"
    USUARIOS ||--o{ RECEITAS : "registra (0..N)"
    USUARIOS ||--|| ORCAMENTOS : "define (1)"
    USUARIOS ||--o{ RECORRENCIAS : "cria (0..N)"
    USUARIOS ||--o{ TOKENS_RECUPERACAO : "gera (0..N)"
    RECORRENCIAS ||--o{ GASTOS : "gera (0..N)"
    GASTOS }o--o| CARTEIRAS : "paga com (item embutido)"
    RECEITAS }o--o| CARTEIRAS : "entra em (item embutido)"
    METAS ||--o{ TRANSACOES : "movimenta (0..N)"
    METAS ||--o| CONQUISTAS : "conclui (0..1)"
    USUARIOS ||--o{ TRANSFERENCIAS : "faz (0..N)"

    USUARIOS {
        string _id
        string nome
        string email
        string telefone
        string senhaHash
        string role
    }
    METAS {
        string _id
        string usuarioId "ref"
        string nome
        string tipo "objetivo ou reserva"
        decimal valorAlvo
        decimal valorAtual
        date prazo
        string prioridade
        date criadaEm
        date concluidaEm
        string corArvore
        bool investimento
        int horizonteMeses "reserva"
        bool minimoAutomatico "reserva"
        decimal valorMinimo "reserva"
    }
    RECEITAS {
        string _id
        string usuarioId "ref"
        string descricao
        string categoria
        string carteira
        string carteiraId "ref logica opcional"
        string data
        decimal valor
        string comentario
        string recorrenciaId "ref opcional"
        bool contabil
    }
    TRANSACOES {
        string _id
        string usuarioId "ref"
        string metaId "ref"
        string carteiraId
        string tipo "deposito ou retirada"
        decimal valor
        date data
    }
    CONQUISTAS {
        string _id "usuarioId:metaId"
        string usuarioId "ref"
        string metaId
        string nome
        decimal valor
        string corArvore
        date criadaEm
        date concluidaEm
    }
    TRANSFERENCIAS {
        string _id
        string usuarioId "ref"
        string origemId
        string destinoId
        decimal valor
        date data
    }
    CARTEIRAS {
        string _id
        string usuarioId "ref unico"
        long versao
        array cartoes "embutido"
        array contas "embutido"
        array dinheiroEReservas "embutido"
        array movsDinheiro "embutido"
    }
    GASTOS {
        string _id
        string usuarioId "ref"
        string descricao
        string categoria
        string carteira
        string carteiraId "ref logica opcional"
        string data
        decimal valor
        string comentario
        string recorrenciaId "ref opcional"
    }
    ORCAMENTOS {
        string _id
        string usuarioId "ref unico"
        decimal valorMensal
    }
    RECORRENCIAS {
        string _id
        string usuarioId "ref"
        string descricao
        string categoria
        string carteira
        string carteiraId "ref logica opcional"
        decimal valor
        string comentario
        int diaDoMes
        bool ativa
        string ultimoMes
    }
    TOKENS_RECUPERACAO {
        string _id
        string usuarioId "ref"
        string tokenHash "unico"
        date expiraEm "TTL"
    }
```

## 6. Exemplos de documentos (JSON)

```json
// usuarios
{ "_id": "u1", "nome": "Lucas", "email": "lucas@exemplo.com",
  "telefone": "31999990000", "senhaHash": "$2a$10$...", "role": "USER" }
```

```json
// metas (objetivo)
{ "_id": "m1", "usuarioId": "u1", "nome": "Viagem de férias", "tipo": "objetivo",
  "valorAlvo": { "$numberDecimal": "3000.00" },
  "valorAtual": { "$numberDecimal": "900.00" },
  "prazo": "2026-12-31", "prioridade": "alta",
  "corArvore": "verde", "investimento": false,
  "criadaEm": "2026-09-01T12:00:00Z", "concluidaEm": null }
```

```json
// metas (reserva de emergência — sem valorAlvo nem prazo)
{ "_id": "m2", "usuarioId": "u1", "nome": "Reserva de emergência", "tipo": "reserva",
  "valorAtual": { "$numberDecimal": "1800.00" }, "prioridade": "alta",
  "horizonteMeses": 6, "minimoAutomatico": false,
  "valorMinimo": { "$numberDecimal": "6000.00" } }
```

```json
// gastos
{ "_id": "g1", "usuarioId": "u1", "descricao": "Mercado",
  "categoria": "Alimentação", "carteira": "Nubank", "carteiraId": "conta-nubank", "data": "2026-10-16",
  "valor": { "$numberDecimal": "142.90" }, "comentario": "", "recorrenciaId": null }
```

```json
// receitas (entrada normal — conta nos totais)
{ "_id": "rc1", "usuarioId": "u1", "descricao": "Salário",
  "categoria": "Salário", "carteira": "Nubank", "carteiraId": "conta-nubank", "data": "2026-10-05",
  "valor": { "$numberDecimal": "3200.00" }, "comentario": "", "recorrenciaId": null, "contabil": true }
```

```json
// conquistas (troféu de meta concluída; _id determinístico usuarioId:metaId)
{ "_id": "u1:m1", "usuarioId": "u1", "metaId": "m1", "nome": "Viagem de férias",
  "valor": { "$numberDecimal": "3000.00" }, "corArvore": "verde",
  "criadaEm": "2026-09-01T12:00:00Z", "concluidaEm": "2026-12-10T18:30:00Z" }
```

```json
// orcamentos
{ "_id": "o1", "usuarioId": "u1", "valorMensal": { "$numberDecimal": "2000.00" } }
```

```json
// recorrencias
{ "_id": "r1", "usuarioId": "u1", "descricao": "Assinatura de streaming",
  "categoria": "Assinaturas", "carteira": "Nubank", "carteiraId": "conta-nubank",
  "valor": { "$numberDecimal": "27.90" }, "comentario": "",
  "diaDoMes": 14, "ativa": true, "ultimoMes": "2026-10" }
```

```json
// carteiras (conteúdo embutido; chaves de denominação com ponto)
{ "_id": "w1", "usuarioId": "u1", "versao": 4,
  "cartoes": [ { "id": "cartao-nubank", "tipo": "cartao", "subtipo": "credito", "apelido": "Nubank", "faturaAtual": 250.0 } ],
  "contas": [ { "id": "conta-nubank", "tipo": "conta", "apelido": "Nubank",
                "saldo": 1240.0, "posicao": "principal" } ],
  "dinheiroEReservas": [ { "id": "dinheiro-especie", "tipo": "dinheiro",
                           "apelido": "Dinheiro na carteira", "saldo": 180.0,
                           "contagem": { "100": 1, "50": 1, "20": 1, "10": 1 } } ],
  "movsDinheiro": [ { "id": 1, "descricao": "Troco do almoço",
                      "categoria": "Dinheiro", "data": "17 out",
                      "valor": -12.0, "entrada": false } ] }
```

---

## 7. Planejado (ainda não implementado)

As coleções abaixo fazem parte do modelo conceitual do projeto, mas **ainda não existem no back-end**. Serão adicionadas conforme as funcionalidades avançarem:

| Coleção | Finalidade |
|---|---|
| `planejamentosMensais` | Planejamento do mês com itens por categoria. |
| `simulacoes` | Histórico de simulações de decisões/compras. |
| `orientacoesIA` | Perguntas e respostas do assistente de IA. O chat com IA atual não persiste conversas: o histórico fica só na sessão da tela e os contadores de limite de uso ficam em memória no back-end; esta coleção seria criada se o histórico passar a ser salvo. |
| `conteudosInvestimento` | Conteúdo educativo geral sobre investimentos. |

> **Já implementadas** (antes listadas aqui como planejadas): a biblioteca de `categorias` por usuário virou coleção própria (`Categoria`), e `transacoes` existe como as movimentações de meta (`MovimentacaoMeta`). Ver a seção 2.

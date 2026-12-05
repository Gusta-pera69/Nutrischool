import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'nutrischool.db';
let databasePromise = null;

// ==========================================
// INICIALIZAÇÃO DO BANCO DE DADOS
// ==========================================

export async function initializeDatabase() {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);

  await db.execAsync('PRAGMA foreign_keys = ON;');

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS Usuario (
      id_usuario INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      senha TEXT NOT NULL,
      CPF TEXT UNIQUE,
      tipo_usuario TEXT NOT NULL,
      status_da_conta TEXT NOT NULL DEFAULT 'ativo',
      data_inativacao TEXT,

      CHECK (tipo_usuario IN ('ALUNO', 'FUNCIONARIO')),

      CHECK (
        (tipo_usuario = 'ALUNO' AND email IS NOT NULL AND CPF IS NULL)
        OR
        (tipo_usuario = 'FUNCIONARIO' AND CPF IS NOT NULL AND email IS NULL)
      ),

      CHECK (status_da_conta IN ('ativo', 'inativo')),

      CHECK (
        (status_da_conta = 'ativo' AND data_inativacao IS NULL)
        OR
        (status_da_conta = 'inativo' AND data_inativacao IS NOT NULL)
      )
    );

    CREATE TABLE IF NOT EXISTS Aluno (
      id_aluno INTEGER PRIMARY KEY AUTOINCREMENT,
      Nome TEXT NOT NULL,
      Turma TEXT NOT NULL,
      id_usuario INTEGER NOT NULL UNIQUE,

      FOREIGN KEY (id_usuario)
        REFERENCES Usuario(id_usuario)
        ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS Funcionario (
      id_funcionario INTEGER PRIMARY KEY AUTOINCREMENT,
      Nome TEXT NOT NULL,
      id_usuario INTEGER NOT NULL UNIQUE,
      acesso TEXT NOT NULL,

      FOREIGN KEY (id_usuario)
        REFERENCES Usuario(id_usuario)
        ON DELETE RESTRICT,

      CHECK (acesso IN ('CANTINA', 'COZINHA_ESCOLA'))
    );

    CREATE TABLE IF NOT EXISTS CardapioMerenda (
      id_cardapio INTEGER PRIMARY KEY AUTOINCREMENT,
      data_cardapio TEXT NOT NULL UNIQUE,
      descricao TEXT NOT NULL,
      horario_limite_confirmacao TEXT NOT NULL,
      imagem_uri TEXT,
      arquivado INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS ConfirmacaoMerenda (
      id_confirmacao INTEGER PRIMARY KEY AUTOINCREMENT,
      id_aluno INTEGER NOT NULL,
      id_cardapio INTEGER NOT NULL,
      data_confirmacao TEXT NOT NULL,

      FOREIGN KEY (id_aluno)
        REFERENCES Aluno(id_aluno)
        ON DELETE RESTRICT,

      FOREIGN KEY (id_cardapio)
        REFERENCES CardapioMerenda(id_cardapio)
        ON DELETE RESTRICT,

      UNIQUE (id_aluno, id_cardapio)
    );

    -- Snapshot imutável do resultado da merenda após o prazo.
    CREATE TABLE IF NOT EXISTS ResultadoMerenda (
      id_resultado INTEGER PRIMARY KEY AUTOINCREMENT,
      id_cardapio INTEGER NOT NULL,
      id_aluno INTEGER NOT NULL,
      resultado TEXT NOT NULL,
      registrado_em TEXT NOT NULL,

      FOREIGN KEY (id_cardapio)
        REFERENCES CardapioMerenda(id_cardapio)
        ON DELETE RESTRICT,

      FOREIGN KEY (id_aluno)
        REFERENCES Aluno(id_aluno)
        ON DELETE RESTRICT,

      CHECK (resultado IN ('CONFIRMOU', 'NAO_CONFIRMOU')),
      UNIQUE (id_cardapio, id_aluno)
    );

    CREATE TABLE IF NOT EXISTS Pedido (
      id_pedido INTEGER PRIMARY KEY AUTOINCREMENT,
      id_aluno INTEGER NOT NULL,
      data_hora_pedido TEXT NOT NULL,
      status TEXT NOT NULL,

      FOREIGN KEY (id_aluno)
        REFERENCES Aluno(id_aluno)
        ON DELETE RESTRICT,

      CHECK (
        status IN ('PENDENTE', 'PREPARANDO', 'PRONTO', 'CANCELADO')
      )
    );

    CREATE TABLE IF NOT EXISTS ProdutoCantina (
      id_produto INTEGER PRIMARY KEY AUTOINCREMENT,
      Nome TEXT NOT NULL,
      Preco REAL NOT NULL,
      Quantidade_estoque INTEGER NOT NULL,
      imagem_uri TEXT,

      CHECK (Preco >= 0),
      CHECK (Quantidade_estoque >= 0)
    );

    CREATE TABLE IF NOT EXISTS ItemPedido (
      id_item INTEGER PRIMARY KEY AUTOINCREMENT,
      id_pedido INTEGER NOT NULL,
      id_produto INTEGER NOT NULL,
      quantidade INTEGER NOT NULL,

      FOREIGN KEY (id_pedido)
        REFERENCES Pedido(id_pedido)
        ON DELETE CASCADE,

      FOREIGN KEY (id_produto)
        REFERENCES ProdutoCantina(id_produto)
        ON DELETE RESTRICT,

      CHECK (quantidade > 0),

      UNIQUE (id_pedido, id_produto)
    );
  `);

  // ==========================================
  // COMPATIBILIDADE COM VERSÕES ANTERIORES
  // ==========================================

  const colunasCardapio = await db.getAllAsync(
    'PRAGMA table_info(CardapioMerenda)'
  );

  const possuiArquivado = colunasCardapio.some(
    (coluna) => coluna.name === 'arquivado'
  );

  if (!possuiArquivado) {
    await db.execAsync(`
      ALTER TABLE CardapioMerenda
      ADD COLUMN arquivado INTEGER NOT NULL DEFAULT 0;
    `);
  }

  const possuiAtualizadoEm = colunasCardapio.some(
    (coluna) => coluna.name === 'atualizado_em'
  );

  if (!possuiAtualizadoEm) {
    await db.execAsync(`
      ALTER TABLE CardapioMerenda
      ADD COLUMN atualizado_em TEXT;
    `);
  }

  await db.execAsync(`
    UPDATE CardapioMerenda
    SET atualizado_em = datetime('now', 'localtime')
    WHERE atualizado_em IS NULL;
  `);

  // ==========================================
  // ÍNDICES PARA OTIMIZAÇÃO DAS CONSULTAS
  // ==========================================

  // IF NOT EXISTS evita recriar os índices toda vez que o app inicia.

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_cardapio_arquivado_data
      ON CardapioMerenda (arquivado, data_cardapio);

    CREATE INDEX IF NOT EXISTS idx_confirmacao_id_cardapio
      ON ConfirmacaoMerenda (id_cardapio);

    CREATE INDEX IF NOT EXISTS idx_resultado_cardapio_resultado
      ON ResultadoMerenda (id_cardapio, resultado);

    CREATE INDEX IF NOT EXISTS idx_pedido_aluno_id
      ON Pedido (id_aluno, id_pedido DESC);

    CREATE INDEX IF NOT EXISTS idx_itempedido_id_produto
      ON ItemPedido (id_produto);

    CREATE INDEX IF NOT EXISTS idx_produtocantina_nome
      ON ProdutoCantina (Nome);

    CREATE INDEX IF NOT EXISTS idx_produtocantina_nome_nocase
      ON ProdutoCantina (Nome COLLATE NOCASE);
  `);

  // ==========================================
  // TESTE TEMPORÁRIO COM 500 PRODUTOS FICTÍCIOS
  // ==========================================

  // Insere os registros apenas uma vez.
  // Remover este bloco depois de concluir o teste de desempenho.

  const testeExistente = await db.getFirstAsync(
    `SELECT COUNT(*) AS total
     FROM ProdutoCantina
     WHERE Nome LIKE 'TESTE DESEMPENHO %';`
  );

  if (Number(testeExistente?.total ?? 0) === 0) {
    await db.withTransactionAsync(async () => {
      for (let i = 1; i <= 500; i++) {
        const numero = String(i).padStart(3, '0');

        await db.runAsync(
          `INSERT INTO ProdutoCantina (
            Nome,
            Preco,
            Quantidade_estoque,
            imagem_uri
          ) VALUES (?, ?, ?, ?);`,
          [`TESTE DESEMPENHO ${numero}`, 5.5, 100, null]
        );
      }
    });
  }

  return db;
}

// ==========================================
// CONEXÃO COM O BANCO
// ==========================================

export async function getDatabase() {
  if (!databasePromise) {
    databasePromise = initializeDatabase().catch((error) => {
      databasePromise = null;
      throw error;
    });
  }

  return databasePromise;
}

// ==========================================
// VERIFICAR TABELAS
// ==========================================

export async function verificarTabelas() {
  const db = await getDatabase();

  return db.getAllAsync(`
    SELECT name
    FROM sqlite_master
    WHERE type = 'table'
      AND name NOT LIKE 'sqlite_%'
    ORDER BY name;
  `);
}

// ==========================================
// CRUD DE CARDÁPIO DA MERENDA
// ==========================================

export async function listarCardapios() {
  const db = await getDatabase();

  return db.getAllAsync(`
    SELECT *
    FROM CardapioMerenda
    ORDER BY data_cardapio DESC;
  `);
}

export async function listarCardapiosAtivos() {
  const db = await getDatabase();

  return db.getAllAsync(`
    SELECT *
    FROM CardapioMerenda
    WHERE arquivado = 0
    ORDER BY data_cardapio ASC;
  `);
}

export async function listarCardapiosArquivados() {
  const db = await getDatabase();

  return db.getAllAsync(`
    SELECT *
    FROM CardapioMerenda
    WHERE arquivado = 1
    ORDER BY data_cardapio DESC;
  `);
}

export async function buscarCardapioPorId(id) {
  const db = await getDatabase();

  return db.getFirstAsync(
    `SELECT *
     FROM CardapioMerenda
     WHERE id_cardapio = ?;`,
    [id]
  );
}

function obterDataHoraLocal() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  const hora = String(agora.getHours()).padStart(2, '0');
  const minuto = String(agora.getMinutes()).padStart(2, '0');
  const segundo = String(agora.getSeconds()).padStart(2, '0');

  return `${ano}-${mes}-${dia} ${hora}:${minuto}:${segundo}`;
}

export async function cadastrarCardapio({
  data_cardapio,
  descricao,
  horario_limite_confirmacao,
  imagem_uri = null,
}) {
  const db = await getDatabase();

  const resultado = await db.runAsync(
    `INSERT INTO CardapioMerenda (
      data_cardapio,
      descricao,
      horario_limite_confirmacao,
      imagem_uri,
      arquivado,
      atualizado_em
    ) VALUES (?, ?, ?, ?, 0, ?);`,
    [
      data_cardapio,
      descricao,
      horario_limite_confirmacao,
      imagem_uri,
      obterDataHoraLocal(),
    ]
  );

  return resultado.lastInsertRowId;
}

export async function atualizarCardapio(
  id,
  {
    data_cardapio,
    descricao,
    horario_limite_confirmacao,
    imagem_uri = null,
  }
) {
  const db = await getDatabase();

  const resultado = await db.runAsync(
    `UPDATE CardapioMerenda
     SET data_cardapio = ?,
         descricao = ?,
         horario_limite_confirmacao = ?,
         imagem_uri = ?,
         atualizado_em = ?
     WHERE id_cardapio = ?
       AND arquivado = 0;`,
    [
      data_cardapario,
      descricao,
      horario_limite_confirmacao,
      imagem_uri,
      obterDataHoraLocal(),
      id,
    ]
  );

  return resultado.changes;
}

export async function arquivarCardapio(id) {
  const db = await getDatabase();

  const resultado = await db.runAsync(
    `UPDATE CardapioMerenda
     SET arquivado = 1
     WHERE id_cardapio = ?
       AND arquivado = 0;`,
    [id]
  );

  return resultado.changes;
}

export async function restaurarCardapio(id) {
  const db = await getDatabase();

  const resultado = await db.runAsync(
    `UPDATE CardapioMerenda
     SET arquivado = 0
     WHERE id_cardapio = ?
       AND arquivado = 1;`,
    [id]
  );

  return resultado.changes;
}

// Mantida para compatibilidade com o código antigo.
export async function excluirCardapio(id) {
  const db = await getDatabase();

  const resultado = await db.runAsync(
    `DELETE FROM CardapioMerenda
     WHERE id_cardapio = ?;`,
    [id]
  );

  return resultado.changes;
}

// ==========================================
// ACOMPANHAMENTO DAS CONFIRMAÇÕES
// ==========================================

export async function listarResumoConfirmacoes() {
  const db = await getDatabase();

  return db.getAllAsync(`
    SELECT
      C.id_cardapio,
      COUNT(CM.id_confirmacao) AS total_confirmacoes
    FROM CardapioMerenda C
    LEFT JOIN ConfirmacaoMerenda CM
      ON CM.id_cardapio = C.id_cardapio
    GROUP BY C.id_cardapio
    ORDER BY C.data_cardapio DESC;
  `);
}

export async function listarAlunosConfirmados(idCardapio) {
  const db = await getDatabase();

  return db.getAllAsync(
    `
      SELECT
        A.id_aluno,
        A.Nome,
        A.Turma,
        CM.data_confirmacao
      FROM ConfirmacaoMerenda CM
      INNER JOIN Aluno A
        ON A.id_aluno = CM.id_aluno
      WHERE CM.id_cardapio = ?
      ORDER BY A.Nome ASC;
    `,
    [idCardapio]
  );
}

// ==========================================
// FECHAMENTO E HISTÓRICO DA MERENDA
// ==========================================

export async function finalizarCardapiosVencidos() {
  const db = await getDatabase();

  const cardapiosAtivos = await db.getAllAsync(`
    SELECT
      id_cardapio,
      data_cardapio,
      horario_limite_confirmacao
    FROM CardapioMerenda
    WHERE arquivado = 0;
  `);

  const agora = new Date();

  const vencidos = (cardapiosAtivos || []).filter((item) => {
    if (!item.data_cardapario || !item.horario_limite_confirmacao) {
      return false;
    }

    const [ano, mes, dia] = String(item.data_cardapario)
      .split('-')
      .map(Number);

    const [hora, minuto] = String(item.horario_limite_confirmacao)
      .split(':')
      .map(Number);

    const prazo = new Date(
      ano,
      mes - 1,
      dia,
      Number.isFinite(hora) ? hora : 0,
      Number.isFinite(minuto) ? minuto : 0,
      0,
      0
    );

    const fimDoDia = new Date(ano, mes - 1, dia, 23, 59, 59, 999);

    return (
      !Number.isNaN(prazo.getTime()) &&
      prazo <= agora &&
      fimDoDia <= agora
    );
  });

  for (const cardapio of vencidos) {
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `
          INSERT OR IGNORE INTO ResultadoMerenda (
            id_cardapio,
            id_aluno,
            resultado,
            registrado_em
          )
          SELECT
            ?,
            A.id_aluno,
            CASE
              WHEN CM.id_confirmacao IS NOT NULL THEN 'CONFIRMOU'
              ELSE 'NAO_CONFIRMOU'
            END,
            ?
          FROM Aluno A
          INNER JOIN Usuario U
            ON U.id_usuario = A.id_usuario
          INNER JOIN CardapioMerenda C
            ON C.id_cardapio = ?
          LEFT JOIN ConfirmacaoMerenda CM
            ON CM.id_aluno = A.id_aluno
           AND CM.id_cardapio = ?
          WHERE U.status_da_conta = 'ativo'
             OR (
               U.status_da_conta = 'inativo'
               AND datetime(U.data_inativacao) >
                   datetime(C.data_cardapio || ' ' || C.horario_limite_confirmacao)
             )
             OR CM.id_confirmacao IS NOT NULL;
        `,
        [
          cardapio.id_cardapio,
          obterDataHoraLocal(),
          cardapio.id_cardapio,
          cardapio.id_cardapio,
        ]
      );

      await db.runAsync(
        `
          UPDATE CardapioMerenda
          SET arquivado = 1
          WHERE id_cardapio = ?
            AND arquivado = 0;
        `,
        [cardapio.id_cardapio]
      );
    });
  }

  return vencidos.length;
}

export async function listarResumoResultadosMerenda() {
  const db = await getDatabase();

  return db.getAllAsync(`
    SELECT
      id_cardapio,
      COUNT(*) AS total_alunos,
      SUM(CASE WHEN resultado = 'CONFIRMOU' THEN 1 ELSE 0 END)
        AS total_confirmaram,
      SUM(CASE WHEN resultado = 'NAO_CONFIRMOU' THEN 1 ELSE 0 END)
        AS total_nao_confirmaram
    FROM ResultadoMerenda
    GROUP BY id_cardapio;
  `);
}

export async function listarAlunosResultadoMerenda(
  idCardapio,
  resultado
) {
  if (!['CONFIRMOU', 'NAO_CONFIRMOU'].includes(resultado)) {
    throw new Error('Resultado de merenda inválido.');
  }

  const db = await getDatabase();

  return db.getAllAsync(
    `
      SELECT
        A.id_aluno,
        A.Nome,
        A.Turma,
        R.registrado_em
      FROM ResultadoMerenda R
      INNER JOIN Aluno A
        ON A.id_aluno = R.id_aluno
      WHERE R.id_cardapio = ?
        AND R.resultado = ?
      ORDER BY A.Nome COLLATE NOCASE ASC;
    `,
    [idCardapio, resultado]
  );
}

// ==========================================
// CRUD DE PRODUTOS DA CANTINA
// ==========================================

function validarDadosProduto({
  Nome,
  Preco,
  Quantidade_estoque,
}) {
  if (typeof Nome !== 'string' || !Nome.trim()) {
    throw new Error('O nome do produto é obrigatório.');
  }

  if (
    Preco === '' ||
    Preco === null ||
    Preco === undefined ||
    !Number.isFinite(Number(Preco)) ||
    Number(Preco) < 0
  ) {
    throw new Error('O preço precisa ser um número válido e não negativo.');
  }

  if (
    Quantidade_estoque === '' ||
    Quantidade_estoque === null ||
    Quantidade_estoque === undefined ||
    !Number.isInteger(Number(Quantidade_estoque)) ||
    Number(Quantidade_estoque) < 0
  ) {
    throw new Error('O estoque precisa ser um número inteiro não negativo.');
  }
}

export async function cadastrarProduto({
  Nome,
  Preco,
  Quantidade_estoque,
  imagem_uri = null,
}) {
  validarDadosProduto({
    Nome,
    Preco,
    Quantidade_estoque,
  });

  const db = await getDatabase();

  const resultado = await db.runAsync(
    `INSERT INTO ProdutoCantina (
      Nome,
      Preco,
      Quantidade_estoque,
      imagem_uri
    ) VALUES (?, ?, ?, ?);`,
    [
      Nome.trim(),
      Number(Preco),
      Number(Quantidade_estoque),
      imagem_uri,
    ]
  );

  return resultado.lastInsertRowId;
}

export async function listarProdutos() {
  const db = await getDatabase();

  return db.getAllAsync(`
    SELECT *
    FROM ProdutoCantina
    ORDER BY Nome ASC;
  `);
}

export async function listarProdutosDisponiveis() {
  const db = await getDatabase();

  return db.getAllAsync(`
    SELECT *
    FROM ProdutoCantina
    WHERE Quantidade_estoque > 0
    ORDER BY Nome ASC;
  `);
}

export async function buscarProdutoPorId(id) {
  const db = await getDatabase();

  return db.getFirstAsync(
    `SELECT *
     FROM ProdutoCantina
     WHERE id_produto = ?;`,
    [id]
  );
}

export async function atualizarProduto(
  id,
  {
    Nome,
    Preco,
    Quantidade_estoque,
    imagem_uri = null,
  }
) {
  validarDadosProduto({
    Nome,
    Preco,
    Quantidade_estoque,
  });

  const db = await getDatabase();

  const resultado = await db.runAsync(
    `UPDATE ProdutoCantina
     SET Nome = ?,
         Preco = ?,
         Quantidade_estoque = ?,
         imagem_uri = ?
     WHERE id_produto = ?;`,
    [
      Nome.trim(),
      Number(Preco),
      Number(Quantidade_estoque),
      imagem_uri,
      id,
    ]
  );

  return resultado.changes;
}

export async function excluirProduto(id) {
  const db = await getDatabase();

  const resultado = await db.runAsync(
    `DELETE FROM ProdutoCantina
     WHERE id_produto = ?;`,
    [id]
  );

  return resultado.changes;
}
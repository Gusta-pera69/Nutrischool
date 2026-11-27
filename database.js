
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
      imagem_uri TEXT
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

  // Compatibilidade com versões anteriores do banco
  const colunasUsuario = await db.getAllAsync(
    'PRAGMA table_info(Usuario)'
  );

  const possuiSenha = colunasUsuario.some(
    (coluna) => coluna.name === 'senha'
  );

  const possuiSenhaHash = colunasUsuario.some(
    (coluna) => coluna.name === 'senha_hash'
  );

  if (!possuiSenha && possuiSenhaHash) {
    await db.execAsync(`
      ALTER TABLE Usuario
      RENAME COLUMN senha_hash TO senha;
    `);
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

// LISTAR CARDÁPIOS
export async function listarCardapios() {
  const db = await getDatabase();

  return db.getAllAsync(`
    SELECT *
    FROM CardapioMerenda
    ORDER BY data_cardapio DESC;
  `);
}

// BUSCAR CARDÁPIO PELO ID
export async function buscarCardapioPorId(id) {
  const db = await getDatabase();

  return db.getFirstAsync(
    `SELECT *
     FROM CardapioMerenda
     WHERE id_cardapio = ?;`,
    [id]
  );
}

// CADASTRAR CARDÁPIO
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
      imagem_uri
    ) VALUES (?, ?, ?, ?);`,
    [
      data_cardapio,
      descricao,
      horario_limite_confirmacao,
      imagem_uri,
    ]
  );

  return resultado.lastInsertRowId;
}

// EDITAR CARDÁPIO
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
         imagem_uri = ?
     WHERE id_cardapio = ?;`,
    [
      data_cardapio,
      descricao,
      horario_limite_confirmacao,
      imagem_uri,
      id,
    ]
  );

  return resultado.changes;
}

// EXCLUIR CARDÁPIO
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
// ACOMPANHAMENTO DAS CONFIRMAÇÕES DA MERENDA
// ==========================================

// LISTAR QUANTIDADE DE CONFIRMAÇÕES POR CARDÁPIO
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

// LISTAR ALUNOS QUE CONFIRMARAM UM CARDÁPIO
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

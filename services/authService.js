
import { getDatabase } from '../database/database';

// ======================================
// CADASTRAR ALUNO
// ======================================

export async function cadastrarAluno({
  nome,
  turma,
  email,
  senha,
}) {
  const db = await getDatabase();

  const nomeLimpo = nome.trim();
  const turmaLimpa = turma.trim();
  const emailLimpo = email.trim().toLowerCase();

  if (!nomeLimpo || !turmaLimpa || !emailLimpo || !senha) {
    throw new Error('Preencha todos os campos.');
  }

  if (!emailLimpo.includes('@')) {
    throw new Error('Digite um e-mail válido.');
  }

  try {
    await db.withTransactionAsync(async () => {

      // 1. Cria a conta na tabela Usuario.
      const resultado = await db.runAsync(
        `INSERT INTO Usuario
          (email, senha, tipo_usuario)
         VALUES (?, ?, 'ALUNO')`,
        [emailLimpo, senha]
      );

      // 2. Recupera o ID da conta criada.
      const idUsuario = resultado.lastInsertRowId;

      // 3. Cria o perfil na tabela Aluno.
      await db.runAsync(
        `INSERT INTO Aluno
          (Nome, Turma, id_usuario)
         VALUES (?, ?, ?)`,
        [nomeLimpo, turmaLimpa, idUsuario]
      );
    });

    return {
      sucesso: true,
      mensagem: 'Aluno cadastrado com sucesso.',
    };

  } catch (error) {
    if (String(error.message).includes('UNIQUE constraint failed')) {
      throw new Error('Este e-mail já está cadastrado.');
    }

    throw error;
  }
}

// ======================================
// CADASTRAR FUNCIONÁRIO
// ======================================

export async function cadastrarFuncionario({
  nome,
  cpf,
  area,
  senha,
}) {
  const db = await getDatabase();

  const nomeLimpo = nome.trim();
  const cpfLimpo = cpf.replace(/\D/g, '');

  if (!nomeLimpo || !cpfLimpo || !area || !senha) {
    throw new Error('Preencha todos os campos.');
  }

  if (cpfLimpo.length !== 11) {
    throw new Error('O CPF precisa ter 11 números.');
  }

  const acesso = area === 'Merenda'
    ? 'COZINHA_ESCOLA'
    : 'CANTINA';

  try {
    await db.withTransactionAsync(async () => {

      // 1. Cria a conta na tabela Usuario.
      const resultado = await db.runAsync(
        `INSERT INTO Usuario
          (CPF, senha, tipo_usuario)
         VALUES (?, ?, 'FUNCIONARIO')`,
        [cpfLimpo, senha]
      );

      // 2. Recupera o ID da conta criada.
      const idUsuario = resultado.lastInsertRowId;

      // 3. Cria o perfil na tabela Funcionario.
      await db.runAsync(
        `INSERT INTO Funcionario
          (Nome, id_usuario, acesso)
         VALUES (?, ?, ?)`,
        [nomeLimpo, idUsuario, acesso]
      );
    });

    return {
      sucesso: true,
      mensagem: 'Funcionário cadastrado com sucesso.',
    };

  } catch (error) {
    if (String(error.message).includes('UNIQUE constraint failed')) {
      throw new Error('Este CPF já está cadastrado.');
    }

    throw error;
  }
}

// ======================================
// LOGIN DO ALUNO
// ======================================

export async function entrarAluno({ email, senha }) {
  const db = await getDatabase();

  const emailLimpo = email.trim().toLowerCase();

  if (!emailLimpo || !senha) {
    throw new Error('Informe o e-mail e a senha.');
  }

  const usuario = await db.getFirstAsync(
    `SELECT
       Usuario.id_usuario,
       Aluno.id_aluno,
       Aluno.Nome,
       Aluno.Turma
     FROM Usuario

     INNER JOIN Aluno
       ON Usuario.id_usuario = Aluno.id_usuario

     WHERE Usuario.email = ?
       AND Usuario.senha = ?
       AND Usuario.tipo_usuario = 'ALUNO'
       AND Usuario.status_da_conta = 'ativo'`,
    [emailLimpo, senha]
  );

  if (!usuario) {
    throw new Error('E-mail ou senha incorretos.');
  }

  return usuario;
}

// ======================================
// LOGIN DO FUNCIONÁRIO
// ======================================

export async function entrarFuncionario({ cpf, senha }) {
  const db = await getDatabase();

  const cpfLimpo = cpf.replace(/\D/g, '');

  if (!cpfLimpo || !senha) {
    throw new Error('Informe o CPF e a senha.');
  }

  const usuario = await db.getFirstAsync(
    `SELECT
       Usuario.id_usuario,
       Funcionario.id_funcionario,
       Funcionario.Nome,
       Funcionario.acesso
     FROM Usuario

     INNER JOIN Funcionario
       ON Usuario.id_usuario = Funcionario.id_usuario

     WHERE Usuario.CPF = ?
       AND Usuario.senha = ?
       AND Usuario.tipo_usuario = 'FUNCIONARIO'
       AND Usuario.status_da_conta = 'ativo'`,
    [cpfLimpo, senha]
  );

  if (!usuario) {
    throw new Error('CPF ou senha incorretos.');
  }

  return usuario;
}

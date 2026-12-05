import { useState } from 'react';

import LoginAlunoScreen from './screens/auth/LoginAlunoScreen';
import CadastroAlunoScreen from './screens/auth/CadastroAlunoScreen';
import LoginFuncionarioScreen from './screens/auth/LoginFuncionarioScreen';
import CadastroFuncionarioScreen from './screens/auth/CadastroFuncionarioScreen';

// Controla a troca entre as telas de login e cadastro sem alterar a navegação do app.
export default function AuthScreen({ perfil, onVoltar, onLoginSuccess }) {
  const [modo, setModo] = useState('login');

  if (perfil === 'Aluno') {
    return modo === 'cadastro' ? (
      <CadastroAlunoScreen
        perfil={perfil}
        modo={modo}
        onModoChange={setModo}
        onVoltar={onVoltar}
        onLoginSuccess={onLoginSuccess}
      />
    ) : (
      <LoginAlunoScreen
        perfil={perfil}
        modo={modo}
        onModoChange={setModo}
        onVoltar={onVoltar}
        onLoginSuccess={onLoginSuccess}
      />
    );
  }

  return modo === 'cadastro' ? (
    <CadastroFuncionarioScreen
      perfil={perfil}
      modo={modo}
      onModoChange={setModo}
      onVoltar={onVoltar}
      onLoginSuccess={onLoginSuccess}
    />
  ) : (
    <LoginFuncionarioScreen
      perfil={perfil}
      modo={modo}
      onModoChange={setModo}
      onVoltar={onVoltar}
      onLoginSuccess={onLoginSuccess}
    />
  );
}

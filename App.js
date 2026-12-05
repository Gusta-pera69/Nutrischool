import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';

import {
  Alert,
  Text,
  View,
} from 'react-native';


import AuthScreen from './AuthScreen';
import AlunoScreen from './screens/AlunoScreen';
import MerendaFuncionarioScreen from './screens/MerendaFuncionarioScreen';
import CantinaFuncionarioScreen from './screens/CantinaFuncionarioScreen';
import HomeScreen from './screens/HomeScreen';

import { styles } from './styles/styles';
import { getDatabase } from './database/database';

// APLICATIVO PRINCIPAL
export default function App() {
  const [perfilSelecionado, setPerfilSelecionado] = useState(null);
  const [tela, setTela] = useState('inicio');
  const [usuarioLogado, setUsuarioLogado] = useState(null);


  // INICIALIZA O BANCO SQLITE
  useEffect(() => {
    getDatabase().catch((erro) => {
      console.error('Erro ao inicializar o banco:', erro);
    });
  }, []);

  // ABRE O LOGIN DO PERFIL ESCOLHIDO
  function abrirLogin(perfil) {
    setPerfilSelecionado(perfil);
    setTela('autenticacao');
  }

  // VOLTA PARA A TELA INICIAL
  function voltarInicio() {
    setTela('inicio');
    setPerfilSelecionado(null);
    setUsuarioLogado(null);
  }

  // ENTRA NA ÁREA DO ALUNO
  function entrarComoAluno(usuario) {
    setUsuarioLogado(usuario);
    setTela('aluno');
  }

  // ENTRA NA ÁREA DO FUNCIONÁRIO
  function entrarComoFuncionario(usuario) {
    const acesso = String(usuario?.acesso || '')
      .trim()
      .toUpperCase();

    console.log('FUNCIONÁRIO RECEBIDO:', usuario);
    console.log('ACESSO RECEBIDO:', acesso);

    if (
      acesso === 'COZINHA_ESCOLA' ||
      acesso === 'MERENDA'
    ) {
      setUsuarioLogado(usuario);
      setTela('merendaFuncionario');
      return;
    }

    if (acesso === 'CANTINA') {
      setUsuarioLogado(usuario);
      setTela('cantinaFuncionario');
      return;
    }

    Alert.alert(
      'Acesso não reconhecido',
      `O sistema recebeu: ${acesso || 'nenhuma área'}.`
    );
  }

  // RECEBE O LOGIN DE QUALQUER PERFIL
  function entrarUsuario(usuario) {
    console.log('LOGIN CONFIRMADO:', usuario);

    if (usuario?.id_aluno) {
      entrarComoAluno(usuario);
      return;
    }

    if (usuario?.id_funcionario) {
      entrarComoFuncionario(usuario);
      return;
    }

    Alert.alert(
      'Erro no login',
      'O login foi realizado, mas os dados do funcionário não foram recebidos corretamente.'
    );
  }

  // SAI DA ÁREA DO ALUNO
  function sairAluno() {
    voltarInicio();
  }

  // SAI DA ÁREA DO FUNCIONÁRIO
  function sairFuncionario() {
    voltarInicio();
  }

  // ÁREA DO ALUNO
  if (tela === 'aluno') {
    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F3F8F4"
        />

        <AlunoScreen
          usuario={usuarioLogado}
          onSair={sairAluno}
        />
      </>
    );
  }

  // ÁREA DO FUNCIONÁRIO DA MERENDA
  if (tela === 'merendaFuncionario') {
    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F3F8F4"
        />

        <MerendaFuncionarioScreen
          usuario={usuarioLogado}
          onSair={sairFuncionario}
        />
      </>
    );
  }

  // ÁREA DO FUNCIONÁRIO DA CANTINA
  if (tela === 'cantinaFuncionario') {
    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F3F8F4"
        />

        <CantinaFuncionarioScreen
          usuario={usuarioLogado}
          onSair={sairFuncionario}
        />
      </>
    );
  }

  // LOGIN OU CADASTRO
  if (tela === 'autenticacao') {
    return (
      <>
        <StatusBar
          style="dark"
          backgroundColor="#F3F8F4"
        />

        <AuthScreen
          perfil={perfilSelecionado}
          onVoltar={voltarInicio}
          onLoginSuccess={entrarUsuario}
        />
      </>
    );
  }

  // TELA INICIAL
  return (
    <>
      <StatusBar style="dark" backgroundColor="#F3F8F4" />
      <HomeScreen onSelecionarPerfil={abrirLogin} />
    </>
  );
}

import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';

import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { MaterialCommunityIcons } from '@expo/vector-icons';

import AuthScreen from './AuthScreen';
import AlunoScreen from './AlunoScreen';
import MerendaFuncionarioScreen from './MerendaFuncionarioScreen';
import CantinaFuncionarioScreen from './CantinaFuncionarioScreen';

import { styles } from './styles';
import { getDatabase } from './database';

// CARTÃO DE SELEÇÃO DE PERFIL
function CartaoPerfil({
  perfil,
  descricao,
  icone,
  aoSelecionar,
}) {
  return (
    <Pressable
      onPress={aoSelecionar}
      style={({ pressed }) => [
        styles.cartao,
        pressed && styles.cartaoPressionado,
      ]}
      accessibilityRole="button"
    >
      <View style={styles.circuloIcone}>
        <MaterialCommunityIcons
          name={icone}
          size={76}
          color="#174B36"
        />
      </View>

      <Text style={styles.nomePerfil}>
        {perfil}
      </Text>

      <Text style={styles.descricao}>
        {descricao}
      </Text>

      <View style={styles.detalheVerde} />
    </Pressable>
  );
}

// APLICATIVO PRINCIPAL
export default function App() {
  const [perfilSelecionado, setPerfilSelecionado] = useState(null);
  const [tela, setTela] = useState('inicio');
  const [usuarioLogado, setUsuarioLogado] = useState(null);

  const { width } = useWindowDimensions();
  const tamanhoLogo = Math.min(width * 0.38, 150);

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
    <View style={styles.tela}>
      <StatusBar
        style="dark"
        backgroundColor="#F3F8F4"
      />

      {/* ONDAS DECORATIVAS */}
      <View
        pointerEvents="none"
        style={styles.ondas}
      >
        <View style={[styles.onda, styles.ondaClara]} />
        <View style={[styles.onda, styles.ondaMedia]} />
        <View style={[styles.onda, styles.ondaVerde]} />
      </View>

      <ScrollView
        contentContainerStyle={styles.conteudo}
        showsVerticalScrollIndicator={false}
      >
        {/* LOGO */}
        <Image
          source={require('./assets/logo.png')}
          style={{
            width: tamanhoLogo,
            height: tamanhoLogo,
          }}
          resizeMode="contain"
        />

        <Text style={styles.marca}>
          NutriSchool
        </Text>

        {/* APRESENTAÇÃO */}
        <View style={styles.apresentacao}>
          <Text style={styles.titulo}>
            Bem-vindo ao NutriSchool!
          </Text>

          <Text style={styles.subtitulo}>
            Selecione seu perfil para continuar.
          </Text>
        </View>

        {/* DIVISOR */}
        <View style={styles.divisor}>
          <View style={styles.linha} />

          <MaterialCommunityIcons
            name="leaf"
            size={25}
            color="#75B28A"
          />

          <View style={styles.linha} />
        </View>

        {/* ALUNO */}
        <CartaoPerfil
          perfil="Aluno"
          descricao="Acesse o cardápio e confira suas refeições."
          icone="school-outline"
          aoSelecionar={() => abrirLogin('Aluno')}
        />

        {/* FUNCIONÁRIO */}
        <CartaoPerfil
          perfil="Funcionário"
          descricao="Cadastre e gerencie os cardápios da merenda."
          icone="chef-hat"
          aoSelecionar={() => abrirLogin('Funcionário')}
        />
      </ScrollView>
    </View>
  );
}
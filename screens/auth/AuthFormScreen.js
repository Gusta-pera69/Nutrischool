
import { useState } from 'react';

import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { styles } from '../../styles/styles';

import {
  cadastrarAluno,
  cadastrarFuncionario,
  entrarAluno,
  entrarFuncionario,
} from '../../services/authService';

// ======================================
// TURMAS DISPONÍVEIS PARA DEMONSTRAÇÃO
// ======================================

const TURMAS = [
  '6º A', '6º B',
  '7º A', '7º B',
  '8º A', '8º B',
  '9º A', '9º B',
  '1ª A', '1ª B',
  '2ª A', '2ª B',
  '3ª A', '3ª B',
];

// ======================================
// FORMATAÇÃO DO CPF
// ======================================

function formatarCPF(valor) {
  const numeros = valor.replace(/\D/g, '').slice(0, 11);

  return numeros
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2');
}

// ======================================
// CAMPO REUTILIZÁVEL
// ======================================

function Campo({
  label,
  placeholder,
  value,
  onChangeText,
  icon,
  keyboardType = 'default',
  password = false,
  mostrarSenha = false,
  alternarSenha,
  autoCapitalize = 'sentences',
  maxLength,
}) {
  return (
    <View style={styles.grupoCampo}>
      <Text style={styles.labelCampo}>
        {label}
      </Text>

      <View style={styles.inputContainer}>
        <MaterialCommunityIcons
          name={icon}
          size={22}
          color="#75A989"
        />

        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="#89978D"
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          secureTextEntry={password && !mostrarSenha}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          maxLength={maxLength}
        />

        {password && (
          <Pressable onPress={alternarSenha}>
            <MaterialCommunityIcons
              name={mostrarSenha ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color="#75A989"
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}

// ======================================
// MENSAGEM PERSONALIZADA
// ======================================

function MensagemFeedback({ feedback, aoFechar }) {
  if (!feedback) return null;

  const sucesso = feedback.tipo === 'sucesso';

  const cor = sucesso ? '#267A49' : '#A65D35';
  const fundo = sucesso ? '#E8F5EB' : '#FFF0E9';
  const borda = sucesso ? '#B9DFC3' : '#F0C9B9';
  const icone = sucesso ? 'check-circle-outline' : 'alert-circle-outline';

  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: fundo,
        borderColor: borda,
        borderWidth: 1,
        borderRadius: 15,
        padding: 13,
        marginBottom: 18,
        gap: 10,
      }}
    >
      <MaterialCommunityIcons
        name={icone}
        size={25}
        color={cor}
      />

      <View style={{ flex: 1 }}>
        <Text style={{ color: cor, fontSize: 15, fontWeight: '700' }}>
          {feedback.titulo}
        </Text>

        <Text style={{ color: '#52645A', fontSize: 13, lineHeight: 19, marginTop: 3 }}>
          {feedback.mensagem}
        </Text>

        {feedback.acao && (
          <Pressable
            onPress={feedback.acao}
            style={{ alignSelf: 'flex-start', marginTop: 9 }}
          >
            <Text style={{ color: cor, fontWeight: '700', fontSize: 13 }}>
              {feedback.textoAcao || 'Continuar'}
            </Text>
          </Pressable>
        )}
      </View>

      <Pressable
        onPress={aoFechar}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Fechar mensagem"
      >
        <MaterialCommunityIcons
          name="close"
          size={19}
          color={cor}
        />
      </Pressable>
    </View>
  );
}

// ======================================
// LOGIN E CADASTRO
// ======================================

export default function AuthFormScreen({ perfil, modo, onModoChange, onVoltar, onLoginSuccess }) {
  const isAluno = perfil === 'Aluno';


  const [nome, setNome] = useState('');
  const [turma, setTurma] = useState('');
  const [identificador, setIdentificador] = useState('');
  const [senha, setSenha] = useState('');

  const [area, setArea] = useState(null);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [processando, setProcessando] = useState(false);

  const [feedback, setFeedback] = useState(null);
  const [turmaAberta, setTurmaAberta] = useState(false);

  const isCadastro = modo === 'cadastro';

  // ====================================
  // EXIBIR MENSAGEM NA TELA
  // ====================================

  function mostrarFeedback(tipo, titulo, mensagem, acao = null, textoAcao = '') {
    setFeedback({
      tipo,
      titulo,
      mensagem,
      acao,
      textoAcao,
    });
  }

  // ====================================
  // ENVIAR FORMULÁRIO
  // ====================================

  async function enviarFormulario() {
    if (processando) return;

    setFeedback(null);

    if (isCadastro && !nome.trim()) {
      mostrarFeedback(
        'erro',
        'Está faltando seu nome',
        'Informe seu nome completo para continuar.'
      );
      return;
    }

    if (isCadastro && isAluno && !turma) {
      mostrarFeedback(
        'erro',
        'Escolha sua turma',
        'Selecione uma das turmas disponíveis na lista.'
      );
      return;
    }

    if (isCadastro && !isAluno && !area) {
      mostrarFeedback(
        'erro',
        'Selecione sua área',
        'Escolha Cantina ou Merenda para continuar.'
      );
      return;
    }

    if (!identificador.trim() || !senha) {
      mostrarFeedback(
        'erro',
        'Campos incompletos',
        'Preencha seu identificador e sua senha.'
      );
      return;
    }

    if (isAluno && !identificador.includes('@')) {
      mostrarFeedback(
        'erro',
        'E-mail inválido',
        'Digite um endereço de e-mail válido.'
      );
      return;
    }

    const cpfSemMascara = identificador.replace(/\D/g, '');

    if (!isAluno && cpfSemMascara.length !== 11) {
      mostrarFeedback(
        'erro',
        'CPF incompleto',
        'Digite os 11 números do CPF para continuar.'
      );
      return;
    }

    try {
      setProcessando(true);

      // =================================
      // CADASTRO
      // =================================

      if (isCadastro) {
        if (isAluno) {
          await cadastrarAluno({
            nome: nome.trim(),
            turma,
            email: identificador.trim(),
            senha,
          });
        } else {
          await cadastrarFuncionario({
            nome: nome.trim(),
            cpf: cpfSemMascara,
            area,
            senha,
          });
        }

        onModoChange('login');
        setSenha('');
        setMostrarSenha(false);
        setTurmaAberta(false);

        mostrarFeedback(
          'sucesso',
          'Cadastro realizado!',
          'Sua conta foi criada. Agora você já pode entrar com seus dados.'
        );

        return;
      }

      // =================================
      // LOGIN DO ALUNO
      // =================================

      if (isAluno) {
        const usuario = await entrarAluno({
          email: identificador.trim(),
          senha,
        });

        onLoginSuccess?.(usuario);
        return;
      }

      // =================================
      // LOGIN DO FUNCIONÁRIO
      // =================================

      const usuario = await entrarFuncionario({
        cpf: cpfSemMascara,
        senha,
      });

      onLoginSuccess?.(usuario);
      return;

    } catch (error) {
      console.error('Erro na autenticação:', error);

      mostrarFeedback(
        'erro',
        'Não foi possível entrar',
        isCadastro
          ? 'Não conseguimos criar sua conta. Confira os dados ou veja se já existe um cadastro com essas informações.'
          : 'E-mail/CPF ou senha incorretos. Confira os dados e tente novamente.'
      );
    } finally {
      setProcessando(false);
    }
  }

  // ====================================
  // ALTERNAR LOGIN E CADASTRO
  // ====================================

  function alternarModo() {
    onModoChange(isCadastro ? 'login' : 'cadastro');
    setSenha('');
    setMostrarSenha(false);
    setFeedback(null);
    setTurmaAberta(false);
  }

  // ====================================
  // INTERFACE
  // ====================================

  return (
    <View style={styles.authTela}>

      {/* BOTÃO VOLTAR */}
      <Pressable
        style={styles.authVoltarFixo}
        onPress={onVoltar}
        accessibilityRole="button"
      >
        <View style={styles.authVoltarIcone}>
          <MaterialCommunityIcons
            name="arrow-left"
            size={25}
            color="#286B4D"
          />
        </View>

        <View>
          <Text style={styles.authVoltarTitulo}>
            Voltar
          </Text>

          <Text style={styles.authVoltarSubtitulo}>
            Escolher outro perfil
          </Text>
        </View>
      </Pressable>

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
        contentContainerStyle={styles.authConteudo}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* ÍCONE DO PERFIL */}
        <View style={styles.authIconePerfil}>
          <MaterialCommunityIcons
            name={isAluno ? 'school-outline' : 'chef-hat'}
            size={50}
            color="#174B36"
          />
        </View>

        {/* TÍTULO */}
        <Text style={styles.authTitulo}>
          {isCadastro ? 'Crie sua conta' : `Login ${perfil}`}
        </Text>

        <Text style={styles.authSubtitulo}>
          {isCadastro
            ? 'Preencha seus dados para começar.'
            : 'Acesse sua conta para continuar.'}
        </Text>

        {/* DIVISOR */}
        <View style={styles.authDivisor}>
          <View style={styles.authLinha} />

          <MaterialCommunityIcons
            name="leaf"
            size={22}
            color="#75B28A"
          />

          <View style={styles.authLinha} />
        </View>

        {/* CARTÃO DO FORMULÁRIO */}
        <View style={styles.authCartao}>

          <MensagemFeedback
            feedback={feedback}
            aoFechar={() => setFeedback(null)}
          />

          {/* NOME */}
          {isCadastro && (
            <Campo
              label="Nome completo"
              placeholder="Digite seu nome"
              value={nome}
              onChangeText={setNome}
              icon="account-outline"
            />
          )}

          {/* TURMA DO ALUNO */}
          {isCadastro && isAluno && (
            <View style={styles.grupoCampo}>
              <Text style={styles.labelCampo}>
                Turma
              </Text>

              <Pressable
                style={styles.inputContainer}
                onPress={() => setTurmaAberta(!turmaAberta)}
                accessibilityRole="button"
                accessibilityLabel="Selecionar turma"
              >
                <MaterialCommunityIcons
                  name="school-outline"
                  size={22}
                  color="#75A989"
                />

                <Text
                  style={{
                    flex: 1,
                    color: turma ? '#26382E' : '#89978D',
                    fontSize: 15,
                    paddingVertical: 12,
                  }}
                >
                  {turma || 'Selecione sua turma'}
                </Text>

                <MaterialCommunityIcons
                  name={turmaAberta ? 'chevron-up' : 'chevron-down'}
                  size={23}
                  color="#75A989"
                />
              </Pressable>

              {turmaAberta && (
                <View
                  style={{
                    marginTop: 7,
                    backgroundColor: '#FFFFFF',
                    borderWidth: 1,
                    borderColor: '#DCE9DF',
                    borderRadius: 13,
                    padding: 6,
                    maxHeight: 220,
                  }}
                >
                  <ScrollView nestedScrollEnabled>
                    {TURMAS.map((opcao) => (
                      <Pressable
                        key={opcao}
                        onPress={() => {
                          setTurma(opcao);
                          setTurmaAberta(false);
                        }}
                        style={{
                          paddingVertical: 11,
                          paddingHorizontal: 13,
                          borderRadius: 9,
                          backgroundColor: turma === opcao ? '#E8F5EB' : '#FFFFFF',
                        }}
                      >
                        <Text
                          style={{
                            color: '#286B4D',
                            fontSize: 15,
                            fontWeight: turma === opcao ? '700' : '500',
                          }}
                        >
                          {opcao}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>
          )}

          {/* ÁREA DO FUNCIONÁRIO */}
          {isCadastro && !isAluno && (
            <View style={styles.grupoCampo}>
              <Text style={styles.labelCampo}>
                Tipo de acesso
              </Text>

              <View style={styles.authOpcoesArea}>
                <Pressable
                  style={[
                    styles.authBotaoArea,
                    area === 'Cantina' && styles.authAreaSelecionada,
                  ]}
                  onPress={() => setArea('Cantina')}
                >
                  <MaterialCommunityIcons
                    name="store-outline"
                    size={23}
                    color="#286B4D"
                  />

                  <Text style={styles.authTextoArea}>
                    Cantina
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.authBotaoArea,
                    area === 'Merenda' && styles.authAreaSelecionada,
                  ]}
                  onPress={() => setArea('Merenda')}
                >
                  <MaterialCommunityIcons
                    name="chef-hat"
                    size={23}
                    color="#286B4D"
                  />

                  <Text style={styles.authTextoArea}>
                    Merenda
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* E-MAIL OU CPF */}
          <Campo
            label={isAluno ? 'E-mail' : 'CPF'}
            placeholder={isAluno ? 'Digite seu e-mail' : '000.000.000-00'}
            value={identificador}
            onChangeText={
              isAluno
                ? setIdentificador
                : (valor) => setIdentificador(formatarCPF(valor))
            }
            icon={
              isAluno
                ? 'email-outline'
                : 'card-account-details-outline'
            }
            keyboardType={isAluno ? 'email-address' : 'numeric'}
            autoCapitalize="none"
            maxLength={isAluno ? undefined : 14}
          />

          {/* SENHA */}
          <Campo
            label="Senha"
            placeholder="Digite sua senha"
            value={senha}
            onChangeText={setSenha}
            icon="lock-outline"
            password
            mostrarSenha={mostrarSenha}
            alternarSenha={() => setMostrarSenha(!mostrarSenha)}
            autoCapitalize="none"
          />

          {/* BOTÃO PRINCIPAL */}
          <Pressable
            style={[
              styles.authBotaoPrincipal,
              processando && { opacity: 0.6 },
            ]}
            onPress={enviarFormulario}
            disabled={processando}
          >
            <Text style={styles.authTextoBotao}>
              {processando
                ? 'AGUARDE...'
                : isCadastro
                  ? 'CRIAR CONTA'
                  : 'ENTRAR'}
            </Text>

            {!processando && (
              <MaterialCommunityIcons
                name="arrow-right"
                size={23}
                color="#FFFFFF"
              />
            )}
          </Pressable>

          {/* ALTERNAR LOGIN E CADASTRO */}
          <View style={styles.authAlternar}>
            <Text style={styles.authTextoAlternar}>
              {isCadastro
                ? 'Já tem uma conta? '
                : 'Não tem uma conta? '}
            </Text>

            <Pressable onPress={alternarModo}>
              <Text style={styles.authLink}>
                {isCadastro ? 'Fazer login' : 'Cadastre-se'}
              </Text>
            </Pressable>
          </View>

        </View>
      </ScrollView>
    </View>
  );
}

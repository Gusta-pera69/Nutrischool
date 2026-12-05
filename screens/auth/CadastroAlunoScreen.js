import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { styles } from '../../styles/styles';
import { cadastrarAluno } from '../../services/authService';

const TURMAS = [
  '6º A', '6º B',
  '7º A', '7º B',
  '8º A', '8º B',
  '9º A', '9º B',
  '1ª A', '1ª B',
  '2ª A', '2ª B',
  '3ª A', '3ª B',
];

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
      <Text style={styles.labelCampo}>{label}</Text>
      <View style={styles.inputContainer}>
        <MaterialCommunityIcons name={icon} size={22} color="#75A989" />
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

function MensagemFeedback({ feedback, aoFechar }) {
  if (!feedback) return null;

  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: '#FFF0E9',
        borderColor: '#F0C9B9',
        borderWidth: 1,
        borderRadius: 15,
        padding: 13,
        marginBottom: 18,
        gap: 10,
      }}
    >
      <MaterialCommunityIcons name="alert-circle-outline" size={25} color="#A65D35" />
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#A65D35', fontSize: 15, fontWeight: '700' }}>
          {feedback.titulo}
        </Text>
        <Text style={{ color: '#52645A', fontSize: 13, lineHeight: 19, marginTop: 3 }}>
          {feedback.mensagem}
        </Text>
      </View>
      <Pressable onPress={aoFechar} hitSlop={8} accessibilityRole="button" accessibilityLabel="Fechar mensagem">
        <MaterialCommunityIcons name="close" size={19} color="#A65D35" />
      </Pressable>
    </View>
  );
}

export default function CadastroAlunoScreen({ onModoChange, onVoltar }) {
  const [nome, setNome] = useState('');
  const [turma, setTurma] = useState('');
  const [turmaAberta, setTurmaAberta] = useState(false);
  const [identificador, setIdentificador] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  function mostrarFeedback(titulo, mensagem) {
    setFeedback({ tipo: 'erro', titulo, mensagem });
  }

  async function enviarFormulario() {
    if (processando) return;
    setFeedback(null);

    if (!nome.trim()) {
      mostrarFeedback('Está faltando seu nome', 'Informe seu nome completo para continuar.');
      return;
    }

    if (!turma) {
      mostrarFeedback('Escolha sua turma', 'Selecione uma das turmas disponíveis na lista.');
      return;
    }

    if (!identificador.trim() || !senha) {
      mostrarFeedback('Campos incompletos', 'Preencha seu identificador e sua senha.');
      return;
    }

    if (!identificador.includes('@')) {
      mostrarFeedback('E-mail inválido', 'Digite um endereço de e-mail válido.');
      return;
    }

    try {
      setProcessando(true);

      await cadastrarAluno({
        nome: nome.trim(),
        turma,
        email: identificador.trim(),
        senha,
      });

      Alert.alert(
        'Cadastro realizado!',
        'Sua conta foi criada. Agora você já pode entrar com seus dados.',
        [{ text: 'OK', onPress: () => onModoChange('login') }]
      );
    } catch (error) {
      console.error('Erro na autenticação:', error);
      mostrarFeedback(
        'Não foi possível criar a conta',
        'Não conseguimos criar sua conta. Confira os dados ou veja se já existe um cadastro com essas informações.'
      );
    } finally {
      setProcessando(false);
    }
  }

  function alternarModo() {
    setSenha('');
    setMostrarSenha(false);
    setFeedback(null);
    onModoChange('login');
  }

  return (
    <View style={styles.authTela}>
      <Pressable style={styles.authVoltarFixo} onPress={onVoltar} accessibilityRole="button">
        <View style={styles.authVoltarIcone}>
          <MaterialCommunityIcons name="arrow-left" size={25} color="#286B4D" />
        </View>
        <View>
          <Text style={styles.authVoltarTitulo}>Voltar</Text>
          <Text style={styles.authVoltarSubtitulo}>Escolher outro perfil</Text>
        </View>
      </Pressable>

      <View pointerEvents="none" style={styles.ondas}>
        <View style={[styles.onda, styles.ondaClara]} />
        <View style={[styles.onda, styles.ondaMedia]} />
        <View style={[styles.onda, styles.ondaVerde]} />
      </View>

      <ScrollView
        contentContainerStyle={styles.authConteudo}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.authIconePerfil}>
          <MaterialCommunityIcons name="school-outline" size={50} color="#174B36" />
        </View>

        <Text style={styles.authTitulo}>Crie sua conta</Text>
        <Text style={styles.authSubtitulo}>Preencha seus dados para começar.</Text>

        <View style={styles.authDivisor}>
          <View style={styles.authLinha} />
          <MaterialCommunityIcons name="leaf" size={22} color="#75B28A" />
          <View style={styles.authLinha} />
        </View>

        <View style={styles.authCartao}>
          <MensagemFeedback feedback={feedback} aoFechar={() => setFeedback(null)} />

          <Campo
            label="Nome completo"
            placeholder="Digite seu nome"
            value={nome}
            onChangeText={setNome}
            icon="account-outline"
          />

          <View style={styles.grupoCampo}>
            <Text style={styles.labelCampo}>Turma</Text>
            <Pressable
              style={styles.inputContainer}
              onPress={() => setTurmaAberta(!turmaAberta)}
              accessibilityRole="button"
              accessibilityLabel="Selecionar turma"
            >
              <MaterialCommunityIcons name="school-outline" size={22} color="#75A989" />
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
                  {TURMAS.map(opcao => (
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

          <Campo
            label="E-mail"
            placeholder="Digite seu e-mail"
            value={identificador}
            onChangeText={setIdentificador}
            icon="email-outline"
            keyboardType="email-address"
            autoCapitalize="none"
          />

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

          <Pressable
            style={[styles.authBotaoPrincipal, processando && { opacity: 0.6 }]}
            onPress={enviarFormulario}
            disabled={processando}
          >
            <Text style={styles.authTextoBotao}>
              {processando ? 'AGUARDE...' : 'CRIAR CONTA'}
            </Text>
            {!processando && (
              <MaterialCommunityIcons name="arrow-right" size={23} color="#FFFFFF" />
            )}
          </Pressable>

          <View style={styles.authAlternar}>
            <Text style={styles.authTextoAlternar}>Já tem uma conta? </Text>
            <Pressable onPress={alternarModo}>
              <Text style={styles.authLink}>Fazer login</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
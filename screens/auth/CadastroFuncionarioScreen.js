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
import { cadastrarFuncionario } from '../../services/authService';

function formatarCPF(valor) {
  const numeros = valor.replace(/\D/g, '').slice(0, 11);
  return numeros
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2');
}

function Campo({ label, placeholder, value, onChangeText, icon, keyboardType = 'default', password = false, mostrarSenha = false, alternarSenha, autoCapitalize = 'sentences', maxLength }) {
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
            <MaterialCommunityIcons name={mostrarSenha ? 'eye-off-outline' : 'eye-outline'} size={22} color="#75A989" />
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

export default function CadastroFuncionarioScreen({ onModoChange, onVoltar }) {
  const [nome, setNome] = useState('');
  const [area, setArea] = useState(null);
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

    const cpfSemMascara = identificador.replace(/\D/g, '');

    if (!nome.trim()) {
      mostrarFeedback('Está faltando seu nome', 'Informe seu nome completo para continuar.');
      return;
    }

    if (!area) {
      mostrarFeedback('Selecione sua área', 'Escolha Cantina ou Merenda para continuar.');
      return;
    }

    if (!identificador.trim() || !senha) {
      mostrarFeedback('Campos incompletos', 'Preencha seu identificador e sua senha.');
      return;
    }

    if (cpfSemMascara.length !== 11) {
      mostrarFeedback('CPF incompleto', 'Digite os 11 números do CPF para continuar.');
      return;
    }

    try {
      setProcessando(true);

      await cadastrarFuncionario({
        nome: nome.trim(),
        cpf: cpfSemMascara,
        area,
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
          <MaterialCommunityIcons name="chef-hat" size={50} color="#174B36" />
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
            <Text style={styles.labelCampo}>Tipo de acesso</Text>

            <View style={styles.authOpcoesArea}>
              <Pressable
                style={[
                  styles.authBotaoArea,
                  area === 'Cantina' && styles.authAreaSelecionada,
                ]}
                onPress={() => setArea('Cantina')}
              >
                <MaterialCommunityIcons name="store-outline" size={23} color="#286B4D" />
                <Text style={styles.authTextoArea}>Cantina</Text>
              </Pressable>

              <Pressable
                style={[
                  styles.authBotaoArea,
                  area === 'Merenda' && styles.authAreaSelecionada,
                ]}
                onPress={() => setArea('Merenda')}
              >
                <MaterialCommunityIcons name="chef-hat" size={23} color="#286B4D" />
                <Text style={styles.authTextoArea}>Merenda</Text>
              </Pressable>
            </View>
          </View>

          <Campo
            label="CPF"
            placeholder="000.000.000-00"
            value={identificador}
            onChangeText={valor => setIdentificador(formatarCPF(valor))}
            icon="card-account-details-outline"
            keyboardType="numeric"
            autoCapitalize="none"
            maxLength={14}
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
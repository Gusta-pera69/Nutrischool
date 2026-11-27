
import React, { useEffect, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  Pressable,
  View,
  Image,
  StyleSheet,
} from 'react-native';

import * as ImagePicker from 'expo-image-picker';

import {
  listarCardapios,
  cadastrarCardapio,
  atualizarCardapio,
  excluirCardapio,
  listarResumoConfirmacoes,
  listarAlunosConfirmados,
} from './database';

function dataLocal(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function hojeLocal() {
  return dataLocal(new Date());
}

function criarData(iso) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

function formatarData(iso) {
  if (!iso) return '';
  return criarData(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

const NOMES_MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril',
  'Maio', 'Junho', 'Julho', 'Agosto',
  'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function Calendario({ data, onChange }) {
  const [mesVisivel, setMesVisivel] = useState(() => {
    const atual = criarData(data);
    return new Date(atual.getFullYear(), atual.getMonth(), 1);
  });

  const hoje = hojeLocal();
  const ano = mesVisivel.getFullYear();
  const mes = mesVisivel.getMonth();

  const primeiroDia = new Date(ano, mes, 1).getDay();
  const quantidadeDias = new Date(ano, mes + 1, 0).getDate();

  const dias = [
    ...Array(primeiroDia).fill(null),
    ...Array.from({ length: quantidadeDias }, (_, i) => i + 1),
  ];

  while (dias.length % 7 !== 0) {
    dias.push(null);
  }

  function mudarMes(direcao) {
    setMesVisivel(new Date(ano, mes + direcao, 1));
  }

  const mesAtual = new Date(
    Number(hoje.slice(0, 4)),
    Number(hoje.slice(5, 7)) - 1,
    1
  );

  const podeVoltar =
    ano > mesAtual.getFullYear() ||
    (ano === mesAtual.getFullYear() &&
      mes > mesAtual.getMonth());

  return (
    <View style={styles.calendario}>
      <View style={styles.calendarioTopo}>
        <Pressable
          style={[
            styles.setaMes,
            !podeVoltar && styles.setaDesabilitada,
          ]}
          disabled={!podeVoltar}
          onPress={() => mudarMes(-1)}
        >
          <Text style={styles.textoSeta}>‹</Text>
        </Pressable>

        <Text style={styles.mesTitulo}>
          {NOMES_MESES[mes]} {ano}
        </Text>

        <Pressable
          style={styles.setaMes}
          onPress={() => mudarMes(1)}
        >
          <Text style={styles.textoSeta}>›</Text>
        </Pressable>
      </View>

      <View style={styles.gradeCalendario}>
        {DIAS_SEMANA.map((dia, index) => (
          <View key={`semana-${index}`} style={styles.celulaDia}>
            <Text style={styles.diaSemana}>{dia}</Text>
          </View>
        ))}

        {dias.map((dia, index) => {
          if (!dia) {
            return (
              <View
                key={`vazio-${index}`}
                style={styles.celulaDia}
              />
            );
          }

          const iso = dataLocal(new Date(ano, mes, dia));
          const selecionado = iso === data;
          const desabilitado = iso < hoje;

          return (
            <Pressable
              key={iso}
              disabled={desabilitado}
              style={[
                styles.celulaDia,
                selecionado && styles.diaSelecionado,
                desabilitado && styles.diaDesabilitado,
              ]}
              onPress={() => onChange(iso)}
            >
              <Text
                style={[
                  styles.numeroDia,
                  selecionado && styles.numeroDiaSelecionado,
                  desabilitado && styles.numeroDiaDesabilitado,
                ]}
              >
                {dia}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function SeletorNumero({
  titulo,
  valor,
  minimo,
  maximo,
  passo = 1,
  onChange,
}) {
  return (
    <View style={styles.seletorNumero}>
      <Text style={styles.seletorTitulo}>{titulo}</Text>

      <View style={styles.controleNumero}>
        <Pressable
          style={styles.botaoNumero}
          onPress={() => onChange(Math.max(minimo, valor - passo))}
        >
          <Text style={styles.textoNumeroBotao}>−</Text>
        </Pressable>

        <Text style={styles.numeroGrande}>
          {String(valor).padStart(2, '0')}
        </Text>

        <Pressable
          style={styles.botaoNumero}
          onPress={() => onChange(Math.min(maximo, valor + passo))}
        >
          <Text style={styles.textoNumeroBotao}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function MerendaFuncionarioScreen({ usuario, onSair }) {
  const [cardapios, setCardapios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [idEdicao, setIdEdicao] = useState(null);
  const [data, setData] = useState(hojeLocal());
  const [descricao, setDescricao] = useState('');
  const [imagemUri, setImagemUri] = useState('');

  const [hora, setHora] = useState(10);
  const [minuto, setMinuto] = useState(0);

  // Estados das confirmações
  const [resumoConfirmacoes, setResumoConfirmacoes] = useState({});
  const [cardapioExpandido, setCardapioExpandido] = useState(null);
  const [alunosConfirmados, setAlunosConfirmados] = useState([]);
  const [carregandoConfirmacoes, setCarregandoConfirmacoes] = useState(false);

  async function carregarCardapios() {
    try {
      setCarregando(true);

      const resultado = await listarCardapios();
      const resumo = await listarResumoConfirmacoes();

      const mapaResumo = {};

      (resumo || []).forEach((item) => {
        mapaResumo[item.id_cardapio] = item.total_confirmacoes;
      });

      setCardapios(resultado || []);
      setResumoConfirmacoes(mapaResumo);
    } catch (erro) {
      console.error(erro);
      Alert.alert('Erro', 'Não foi possível carregar os cardápios.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarCardapios();
  }, []);

  async function verConfirmacoes(idCardapio) {
    if (cardapioExpandido === idCardapio) {
      setCardapioExpandido(null);
      setAlunosConfirmados([]);
      return;
    }

    try {
      setCarregandoConfirmacoes(true);
      setCardapioExpandido(idCardapio);
      setAlunosConfirmados([]);

      const resultado = await listarAlunosConfirmados(idCardapio);
      setAlunosConfirmados(resultado || []);
    } catch (erro) {
      console.error(erro);
      Alert.alert('Erro', 'Não foi possível carregar as confirmações.');
    } finally {
      setCarregandoConfirmacoes(false);
    }
  }

  async function selecionarImagem() {
    try {
      const permissao =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissao.granted) {
        Alert.alert(
          'Permissão necessária',
          'Precisamos de acesso à galeria para selecionar uma imagem.'
        );
        return;
      }

      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!resultado.canceled && resultado.assets?.length > 0) {
        setImagemUri(resultado.assets[0].uri);
      }
    } catch (erro) {
      console.error(erro);
      Alert.alert('Erro', 'Não foi possível abrir a galeria.');
    }
  }

  function limparFormulario() {
    setIdEdicao(null);
    setData(hojeLocal());
    setDescricao('');
    setImagemUri('');
    setHora(10);
    setMinuto(0);
  }

  async function salvarCardapio() {
    if (!data || !descricao.trim()) {
      Alert.alert('Atenção', 'Preencha a data e a descrição.');
      return;
    }

    const hoje = hojeLocal();

    if (data < hoje) {
      Alert.alert(
        'Data inválida',
        'Não é possível cadastrar um cardápio para uma data passada.'
      );
      return;
    }

    const horarioLimite =
      `${String(hora).padStart(2, '0')}:` +
      `${String(minuto).padStart(2, '0')}`;

    const agora = new Date();
    const horarioAtual =
      agora.getHours() * 60 + agora.getMinutes();

    const horarioEscolhido = hora * 60 + minuto;

    if (data === hoje && horarioEscolhido <= horarioAtual) {
      Alert.alert(
        'Horário inválido',
        'O horário limite precisa ser posterior ao horário atual.'
      );
      return;
    }

    try {
      setSalvando(true);

      const dados = {
        data_cardapio: data,
        descricao: descricao.trim(),
        horario_limite_confirmacao: horarioLimite,
        imagem_uri: imagemUri || null,
      };

      if (idEdicao) {
        await atualizarCardapio(idEdicao, dados);
        Alert.alert('Sucesso', 'Cardápio atualizado!');
      } else {
        await cadastrarCardapio(dados);
        Alert.alert('Sucesso', 'Cardápio cadastrado!');
      }

      limparFormulario();
      await carregarCardapios();
    } catch (erro) {
      console.error(erro);
      Alert.alert(
        'Erro',
        'Não foi possível salvar. Verifique se já existe um cardápio para essa data.'
      );
    } finally {
      setSalvando(false);
    }
  }

  function editarCardapio(item) {
    setIdEdicao(item.id_cardapio);
    setData(item.data_cardapio || hojeLocal());
    setDescricao(item.descricao || '');
    setImagemUri(item.imagem_uri || '');

    const partes = (item.horario_limite_confirmacao || '10:00')
      .split(':')
      .map(Number);

    setHora(partes[0] || 0);
    setMinuto(partes[1] || 0);
  }

  function confirmarExclusao(id) {
    Alert.alert(
      'Excluir cardápio',
      'Tem certeza que deseja excluir este cardápio?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await excluirCardapio(id);
              await carregarCardapios();
              Alert.alert('Sucesso', 'Cardápio excluído.');
            } catch (erro) {
              console.error(erro);
              Alert.alert(
                'Não foi possível excluir',
                'Este cardápio pode possuir confirmações de alunos vinculadas a ele.'
              );
            }
          },
        },
      ]
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topo}>
        <View>
          <Text style={styles.marca}>NutriSchool</Text>
          <Text style={styles.titulo}>Área da Merenda</Text>
          <Text style={styles.subtitulo}>
            Olá, {usuario?.Nome || 'Funcionário'}!
          </Text>
        </View>

        <Pressable style={styles.botaoSair} onPress={onSair}>
          <Text style={styles.textoBotaoSair}>Sair</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.conteudo}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.cabecalhoSecao}>
          <Text style={styles.tituloPagina}>Gerenciamento</Text>
          <Text style={styles.descricaoPagina}>
            Cadastre e organize os cardápios da escola.
          </Text>
        </View>

        <View style={styles.cartao}>
          <Text style={styles.tituloSecao}>
            {idEdicao ? 'Editar cardápio' : 'Novo cardápio'}
          </Text>

          <Text style={styles.label}>Data do cardápio</Text>

          <View style={styles.dataEscolhida}>
            <Text style={styles.iconeData}>▦</Text>
            <View>
              <Text style={styles.dataEscolhidaLabel}>
                Data selecionada
              </Text>
              <Text style={styles.dataEscolhidaValor}>
                {formatarData(data)}
              </Text>
            </View>
          </View>

          <Calendario data={data} onChange={setData} />

          <Text style={styles.label}>Descrição da merenda</Text>
          <TextInput
            style={[styles.input, styles.inputGrande]}
            placeholder="Descreva os alimentos do dia..."
            placeholderTextColor="#89958C"
            value={descricao}
            onChangeText={setDescricao}
            multiline
          />

          <Text style={styles.label}>
            Horário limite para confirmação
          </Text>

          <View style={styles.horarioCard}>
            <Text style={styles.horarioSelecionado}>
              {String(hora).padStart(2, '0')}:
              {String(minuto).padStart(2, '0')}
            </Text>

            <Text style={styles.horarioAjuda}>
              Escolha a hora e os minutos
            </Text>

            <View style={styles.controlesHorario}>
              <SeletorNumero
                titulo="Hora"
                valor={hora}
                minimo={0}
                maximo={23}
                onChange={setHora}
              />

              <Text style={styles.doisPontos}>:</Text>

              <SeletorNumero
                titulo="Minutos"
                valor={minuto}
                minimo={0}
                maximo={55}
                passo={5}
                onChange={setMinuto}
              />
            </View>
          </View>

          <Text style={styles.label}>Imagem do cardápio</Text>

          <Pressable
            style={styles.seletorImagem}
            onPress={selecionarImagem}
          >
            {imagemUri ? (
              <Image
                source={{ uri: imagemUri }}
                style={styles.previaImagem}
              />
            ) : (
              <View style={styles.areaSemImagem}>
                <Text style={styles.iconeImagem}>＋</Text>
                <Text style={styles.textoSelecionar}>
                  Selecionar imagem da galeria
                </Text>
                <Text style={styles.textoSecundario}>
                  Toque aqui para escolher uma foto
                </Text>
              </View>
            )}
          </Pressable>

          {imagemUri ? (
            <View style={styles.acoesImagem}>
              <Pressable
                style={styles.botaoTrocarImagem}
                onPress={selecionarImagem}
              >
                <Text style={styles.textoTrocarImagem}>
                  Trocar imagem
                </Text>
              </Pressable>

              <Pressable
                style={styles.botaoRemoverImagem}
                onPress={() => setImagemUri('')}
              >
                <Text style={styles.textoRemoverImagem}>
                  Remover
                </Text>
              </Pressable>
            </View>
          ) : null}

          <Pressable
            style={[
              styles.botaoPrincipal,
              salvando && styles.desabilitado,
            ]}
            onPress={salvarCardapio}
            disabled={salvando}
          >
            <Text style={styles.textoBotaoPrincipal}>
              {salvando
                ? 'Salvando...'
                : idEdicao
                  ? 'Salvar alterações'
                  : 'Cadastrar cardápio'}
            </Text>
          </Pressable>

          {idEdicao && (
            <Pressable
              style={styles.botaoCancelar}
              onPress={limparFormulario}
            >
              <Text style={styles.textoCancelar}>
                Cancelar edição
              </Text>
            </Pressable>
          )}
        </View>

        <View style={styles.areaLista}>
          <View style={styles.linhaTitulo}>
            <View>
              <Text style={styles.tituloSecao}>
                Cardápios cadastrados
              </Text>
              <Text style={styles.contador}>
                {cardapios.length} cardápio(s)
              </Text>
            </View>

            <Pressable onPress={carregarCardapios}>
              <Text style={styles.atualizar}>Atualizar</Text>
            </Pressable>
          </View>

          {carregando ? (
            <ActivityIndicator size="large" color="#287A4B" />
          ) : cardapios.length === 0 ? (
            <View style={styles.vazio}>
              <Text style={styles.vazioTitulo}>
                Nenhum cardápio ainda
              </Text>
              <Text style={styles.vazioTexto}>
                Os cardápios cadastrados aparecerão aqui.
              </Text>
            </View>
          ) : (
            cardapios.map((item) => (
              <View
                key={item.id_cardapio}
                style={styles.cardCardapio}
              >
                {item.imagem_uri ? (
                  <Image
                    source={{ uri: item.imagem_uri }}
                    style={styles.imagemCardapio}
                  />
                ) : null}

                <View style={styles.conteudoCard}>
                  <Text style={styles.dataCardapio}>
                    {formatarData(item.data_cardapio)}
                  </Text>

                  <Text style={styles.descricaoCardapio}>
                    {item.descricao}
                  </Text>

                  <Text style={styles.horario}>
                    Limite de confirmação:{' '}
                    {item.horario_limite_confirmacao}
                  </Text>
                </View>

                {/* ACOMPANHAMENTO DAS CONFIRMAÇÕES */}
                <View style={styles.areaConfirmacoes}>
                  <Text style={styles.totalConfirmacoes}>
                    {resumoConfirmacoes[item.id_cardapio] || 0}
                    {' '}aluno(s) confirmaram
                  </Text>

                  <Pressable
                    style={styles.botaoConfirmacoes}
                    onPress={() => verConfirmacoes(item.id_cardapio)}
                  >
                    <Text style={styles.textoBotaoConfirmacoes}>
                      {cardapioExpandido === item.id_cardapio
                        ? 'Fechar lista'
                        : 'Ver alunos confirmados'}
                    </Text>
                  </Pressable>

                  {cardapioExpandido === item.id_cardapio && (
                    <View style={styles.listaConfirmacoes}>
                      {carregandoConfirmacoes ? (
                        <ActivityIndicator color="#287A4B" />
                      ) : alunosConfirmados.length === 0 ? (
                        <Text style={styles.semConfirmacoes}>
                          Nenhum aluno confirmou ainda.
                        </Text>
                      ) : (
                        alunosConfirmados.map((aluno) => (
                          <View
                            key={aluno.id_aluno}
                            style={styles.alunoConfirmado}
                          >
                            <View>
                              <Text style={styles.nomeAluno}>
                                {aluno.Nome}
                              </Text>
                              <Text style={styles.turmaAluno}>
                                Turma: {aluno.Turma}
                              </Text>
                            </View>

                            <Text style={styles.checkConfirmacao}>
                              ✓
                            </Text>
                          </View>
                        ))
                      )}
                    </View>
                  )}
                </View>

                <View style={styles.acoes}>
                  <Pressable
                    style={styles.botaoEditar}
                    onPress={() => editarCardapio(item)}
                  >
                    <Text style={styles.textoAcao}>Editar</Text>
                  </Pressable>

                  <Pressable
                    style={styles.botaoExcluir}
                    onPress={() => confirmarExclusao(item.id_cardapio)}
                  >
                    <Text style={styles.textoAcao}>Excluir</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F7F3',
  },
  topo: {
    backgroundColor: '#174B36',
    paddingTop: 55,
    paddingHorizontal: 22,
    paddingBottom: 28,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  marca: {
    color: '#BCE3C7',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1,
  },
  titulo: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: 'bold',
    marginTop: 6,
  },
  subtitulo: {
    color: '#D8EBDD',
    fontSize: 14,
    marginTop: 5,
  },
  botaoSair: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  textoBotaoSair: {
    color: '#174B36',
    fontWeight: 'bold',
  },
  conteudo: {
    padding: 18,
    paddingBottom: 45,
  },
  cabecalhoSecao: {
    marginBottom: 18,
  },
  tituloPagina: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#174B36',
  },
  descricaoPagina: {
    color: '#748176',
    fontSize: 14,
    marginTop: 5,
  },
  cartao: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 19,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: '#E5ECE5',
  },
  tituloSecao: {
    color: '#174B36',
    fontSize: 19,
    fontWeight: 'bold',
  },
  label: {
    color: '#34483B',
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 19,
    fontSize: 14,
  },
  dataEscolhida: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF4EC',
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
  },
  iconeData: {
    color: '#287A4B',
    fontSize: 28,
    marginRight: 13,
  },
  dataEscolhidaLabel: {
    color: '#748176',
    fontSize: 12,
  },
  dataEscolhidaValor: {
    color: '#174B36',
    fontWeight: 'bold',
    fontSize: 16,
    marginTop: 3,
    textTransform: 'capitalize',
  },
  calendario: {
    backgroundColor: '#F8FAF8',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E5ECE5',
  },
  calendarioTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  mesTitulo: {
    color: '#174B36',
    fontSize: 16,
    fontWeight: 'bold',
  },
  setaMes: {
    width: 38,
    height: 38,
    backgroundColor: '#E5F1E7',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setaDesabilitada: {
    opacity: 0.3,
  },
  textoSeta: {
    color: '#287A4B',
    fontSize: 26,
    lineHeight: 30,
  },
  gradeCalendario: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  celulaDia: {
    width: '14.2857%',
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  diaSemana: {
    color: '#89958C',
    fontWeight: 'bold',
    fontSize: 12,
  },
  numeroDia: {
    color: '#34483B',
    fontSize: 14,
  },
  diaSelecionado: {
    backgroundColor: '#287A4B',
  },
  numeroDiaSelecionado: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  diaDesabilitado: {
    opacity: 0.3,
  },
  numeroDiaDesabilitado: {
    color: '#89958C',
  },
  input: {
    backgroundColor: '#F7F9F7',
    borderWidth: 1,
    borderColor: '#E0E9E1',
    borderRadius: 11,
    padding: 14,
    color: '#263B2D',
    fontSize: 15,
  },
  inputGrande: {
    minHeight: 105,
    textAlignVertical: 'top',
  },
  horarioCard: {
    backgroundColor: '#F7FAF7',
    borderRadius: 14,
    padding: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5ECE5',
  },
  horarioSelecionado: {
    color: '#174B36',
    fontSize: 34,
    fontWeight: 'bold',
  },
  horarioAjuda: {
    color: '#89958C',
    fontSize: 12,
    marginTop: 3,
  },
  controlesHorario: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginTop: 16,
  },
  seletorNumero: {
    alignItems: 'center',
    flex: 1,
  },
  seletorTitulo: {
    color: '#748176',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  controleNumero: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoNumero: {
    width: 34,
    height: 38,
    backgroundColor: '#E5F1E7',
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoNumeroBotao: {
    color: '#287A4B',
    fontSize: 22,
    fontWeight: 'bold',
  },
  numeroGrande: {
    color: '#174B36',
    fontSize: 20,
    fontWeight: 'bold',
    marginHorizontal: 9,
  },
  doisPontos: {
    color: '#174B36',
    fontSize: 23,
    fontWeight: 'bold',
    marginTop: 18,
  },
  seletorImagem: {
    borderWidth: 1,
    borderColor: '#BBD4C0',
    borderStyle: 'dashed',
    borderRadius: 13,
    overflow: 'hidden',
    backgroundColor: '#F7FAF7',
    minHeight: 145,
    justifyContent: 'center',
    alignItems: 'center',
  },
  areaSemImagem: {
    alignItems: 'center',
    padding: 20,
  },
  iconeImagem: {
    fontSize: 35,
    color: '#287A4B',
    fontWeight: '300',
  },
  textoSelecionar: {
    color: '#287A4B',
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: 5,
  },
  textoSecundario: {
    color: '#89958C',
    fontSize: 12,
    marginTop: 5,
  },
  previaImagem: {
    width: '100%',
    height: 190,
    resizeMode: 'cover',
  },
  acoesImagem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  botaoTrocarImagem: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#E6F2E8',
    borderRadius: 8,
  },
  textoTrocarImagem: {
    color: '#287A4B',
    fontWeight: 'bold',
    fontSize: 13,
  },
  botaoRemoverImagem: {
    padding: 8,
  },
  textoRemoverImagem: {
    color: '#B94040',
    fontSize: 13,
    fontWeight: '600',
  },
  botaoPrincipal: {
    backgroundColor: '#287A4B',
    borderRadius: 11,
    padding: 16,
    alignItems: 'center',
    marginTop: 23,
  },
  desabilitado: {
    opacity: 0.6,
  },
  textoBotaoPrincipal: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  botaoCancelar: {
    padding: 13,
    alignItems: 'center',
  },
  textoCancelar: {
    color: '#68756C',
    fontWeight: '600',
  },
  areaLista: {
    marginBottom: 20,
  },
  linhaTitulo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  contador: {
    color: '#89958C',
    fontSize: 12,
    marginTop: 4,
  },
  atualizar: {
    color: '#287A4B',
    fontWeight: 'bold',
  },
  vazio: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 25,
    alignItems: 'center',
  },
  vazioTitulo: {
    color: '#34483B',
    fontWeight: 'bold',
    fontSize: 15,
  },
  vazioTexto: {
    color: '#89958C',
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
  },
  cardCardapio: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    marginBottom: 15,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5ECE5',
  },
  imagemCardapio: {
    width: '100%',
    height: 175,
    resizeMode: 'cover',
  },
  conteudoCard: {
    padding: 16,
  },
  dataCardapio: {
    color: '#287A4B',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  descricaoCardapio: {
    color: '#34483B',
    fontSize: 15,
    lineHeight: 22,
  },
  horario: {
    color: '#68756C',
    fontSize: 13,
    marginTop: 10,
  },
  acoes: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  botaoEditar: {
    backgroundColor: '#287A4B',
    padding: 12,
    borderRadius: 9,
    flex: 1,
    alignItems: 'center',
  },
  botaoExcluir: {
    backgroundColor: '#B94040',
    padding: 12,
    borderRadius: 9,
    flex: 1,
    alignItems: 'center',
  },
  textoAcao: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  // Estilos das confirmações
  areaConfirmacoes: {
    marginTop: 0,
    marginHorizontal: 16,
    marginBottom: 14,
    padding: 13,
    backgroundColor: '#F0F7F1',
    borderRadius: 12,
  },
  totalConfirmacoes: {
    color: '#174B36',
    fontSize: 16,
    fontWeight: 'bold',
  },
  botaoConfirmacoes: {
    backgroundColor: '#287A4B',
    padding: 12,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 10,
  },
  textoBotaoConfirmacoes: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  listaConfirmacoes: {
    marginTop: 12,
  },
  semConfirmacoes: {
    color: '#748176',
    textAlign: 'center',
    padding: 12,
  },
  alunoConfirmado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 9,
    marginBottom: 7,
  },
  nomeAluno: {
    color: '#174B36',
    fontWeight: 'bold',
    fontSize: 14,
  },
  turmaAluno: {
    color: '#748176',
    fontSize: 12,
    marginTop: 3,
  },
  checkConfirmacao: {
    color: '#287A4B',
    fontSize: 22,
    fontWeight: 'bold',
  },
});

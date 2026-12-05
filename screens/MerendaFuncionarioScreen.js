import React, { useEffect, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  FlatList,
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
  listarCardapiosAtivos,
  listarCardapiosArquivados,
  cadastrarCardapio,
  atualizarCardapio,
  excluirCardapio,
  listarResumoConfirmacoes,
  listarAlunosConfirmados,
  finalizarCardapiosVencidos,
  listarResumoResultadosMerenda,
  listarAlunosResultadoMerenda,
} from '../database/database';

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

function formatarDataHoraAtualizacao(valor) {
  if (!valor) return 'Não disponível';

  const [data, hora = '00:00:00'] = String(valor).split(' ');
  const [ano, mes, dia] = data.split('-').map(Number);
  const [horas, minutos] = hora.split(':').map(Number);
  const momento = new Date(ano, mes - 1, dia, horas || 0, minutos || 0);

  return momento.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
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
  const [cardapiosHistorico, setCardapiosHistorico] = useState([]);
  const [abaLista, setAbaLista] = useState('ativos');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [idEdicao, setIdEdicao] = useState(null);
  const [telaCardapio, setTelaCardapio] = useState('lista');
  const [data, setData] = useState(hojeLocal());
  const [descricao, setDescricao] = useState('');
  const [imagemUri, setImagemUri] = useState('');

  const [hora, setHora] = useState(10);
  const [minuto, setMinuto] = useState(0);

  const [resumoConfirmacoes, setResumoConfirmacoes] = useState({});
  const [resumoHistorico, setResumoHistorico] = useState({});
  const [cardapioExpandido, setCardapioExpandido] = useState(null);
  const [alunosConfirmados, setAlunosConfirmados] = useState([]);
  const [alunosNaoConfirmaram, setAlunosNaoConfirmaram] = useState([]);
  const [carregandoConfirmacoes, setCarregandoConfirmacoes] = useState(false);

  async function carregarCardapios(mostrarCarregando = true) {
    try {
      if (mostrarCarregando) setCarregando(true);

      // Fecha automaticamente os cardápios que já passaram do dia/prazo.
      await finalizarCardapiosVencidos();

      const [
        ativos,
        historico,
        resumo,
        resumoResultados,
      ] = await Promise.all([
        listarCardapiosAtivos(),
        listarCardapiosArquivados(),
        listarResumoConfirmacoes(),
        listarResumoResultadosMerenda(),
      ]);

      const mapaResumo = {};
      (resumo || []).forEach((item) => {
        mapaResumo[item.id_cardapio] = Number(item.total_confirmacoes || 0);
      });

      const mapaHistorico = {};
      (resumoResultados || []).forEach((item) => {
        mapaHistorico[item.id_cardapio] = {
          totalAlunos: Number(item.total_alunos || 0),
          confirmaram: Number(item.total_confirmaram || 0),
          naoConfirmaram: Number(item.total_nao_confirmaram || 0),
        };
      });

      setCardapios(ativos || []);
      setCardapiosHistorico(historico || []);
      setResumoConfirmacoes(mapaResumo);
      setResumoHistorico(mapaHistorico);
    } catch (erro) {
      console.error(erro);
      Alert.alert('Erro', 'Não foi possível carregar os cardápios e o histórico.');
    } finally {
      if (mostrarCarregando) setCarregando(false);
    }
  }

  useEffect(() => {
    carregarCardapios();
  }, []);

  useEffect(() => {
    const intervalo = setInterval(() => {
      carregarCardapios(false);
    }, 10000);

    return () => clearInterval(intervalo);
  }, []);

  async function verConfirmacoes(idCardapio, historico = false) {
    if (cardapioExpandido === idCardapio) {
      setCardapioExpandido(null);
      setAlunosConfirmados([]);
      setAlunosNaoConfirmaram([]);
      return;
    }

    try {
      setCarregandoConfirmacoes(true);
      setCardapioExpandido(idCardapio);
      setAlunosConfirmados([]);
      setAlunosNaoConfirmaram([]);

      if (historico) {
        if (resumoHistorico[idCardapio]) {
          const [confirmados, naoConfirmados] = await Promise.all([
            listarAlunosResultadoMerenda(idCardapio, 'CONFIRMOU'),
            listarAlunosResultadoMerenda(idCardapio, 'NAO_CONFIRMOU'),
          ]);

          setAlunosConfirmados(confirmados || []);
          setAlunosNaoConfirmaram(naoConfirmados || []);
        } else {
          // Para cardápios arquivados antes desta atualização, ainda exibimos
          // as confirmações originais, sem inventar quem deixou de confirmar.
          const confirmados = await listarAlunosConfirmados(idCardapio);
          setAlunosConfirmados(confirmados || []);
          setAlunosNaoConfirmaram([]);
        }
      } else {
        const resultado = await listarAlunosConfirmados(idCardapio);
        setAlunosConfirmados(resultado || []);
      }
    } catch (erro) {
      console.error(erro);
      Alert.alert('Erro', 'Não foi possível carregar os resultados da merenda.');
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
      setTelaCardapio('lista');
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

  function abrirNovoCardapio() {
    limparFormulario();
    setTelaCardapio('formulario');
  }

  function cancelarFormulario() {
    limparFormulario();
    setTelaCardapio('lista');
  }

  function editarCardapio(item) {
    setIdEdicao(item.id_cardapio);
    setTelaCardapio('formulario');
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

      {telaCardapio === 'formulario' ? (
      <ScrollView
        contentContainerStyle={styles.conteudo}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {telaCardapio === 'formulario' ? (
          <>
            <View style={styles.cabecalhoSecao}>
              <Text style={styles.tituloPagina}>
                {idEdicao ? 'Editar cardápio' : 'Novo cardápio'}
              </Text>
              <Text style={styles.descricaoPagina}>
                {idEdicao
                  ? 'Atualize as informações deste cardápio.'
                  : 'Preencha as informações para cadastrar a merenda.'}
              </Text>
            </View>

            <View style={styles.cartao}>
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

              <Pressable
                style={styles.botaoCancelar}
                onPress={cancelarFormulario}
                disabled={salvando}
              >
                <Text style={styles.textoCancelar}>
                  Voltar para os cardápios
                </Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <View style={styles.cabecalhoSecao}>
              <Text style={styles.tituloPagina}>Gerenciamento</Text>
              <Text style={styles.descricaoPagina}>
                Organize os cardápios ativos e consulte os resultados anteriores.
              </Text>
            </View>

            <Pressable
              style={styles.botaoPrincipal}
              onPress={abrirNovoCardapio}
            >
              <Text style={styles.textoBotaoPrincipal}>
                ＋ Novo cardápio
              </Text>
            </Pressable>

            <View style={styles.navegacaoLista}>
              <Pressable
                style={[
                  styles.botaoLista,
                  abaLista === 'ativos' && styles.botaoListaSelecionado,
                ]}
                onPress={() => {
                  setAbaLista('ativos');
                  setCardapioExpandido(null);
                  setAlunosConfirmados([]);
                  setAlunosNaoConfirmaram([]);
                }}
              >
                <Text
                  style={[
                    styles.textoLista,
                    abaLista === 'ativos' && styles.textoListaSelecionado,
                  ]}
                >
                  Ativos ({cardapios.length})
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.botaoLista,
                  abaLista === 'historico' && styles.botaoListaSelecionado,
                ]}
                onPress={() => {
                  setAbaLista('historico');
                  setCardapioExpandido(null);
                  setAlunosConfirmados([]);
                  setAlunosNaoConfirmaram([]);
                }}
              >
                <Text
                  style={[
                    styles.textoLista,
                    abaLista === 'historico' && styles.textoListaSelecionado,
                  ]}
                >
                  Histórico ({cardapiosHistorico.length})
                </Text>
              </Pressable>
            </View>

            <View style={styles.areaLista}>
              <View style={styles.linhaTitulo}>
                <View>
                  <Text style={styles.tituloSecao}>
                    {abaLista === 'ativos' ? 'Cardápios ativos' : 'Histórico da merenda'}
                  </Text>
                  <Text style={styles.contador}>
                    {abaLista === 'ativos'
                      ? 'Cardápios aguardando o encerramento do prazo'
                      : 'Cardápios encerrados com resultados preservados'}
                  </Text>
                </View>

                <Pressable onPress={() => carregarCardapios()}>
                  <Text style={styles.atualizar}>Atualizar</Text>
                </Pressable>
              </View>

              {carregando ? (
                <ActivityIndicator size="large" color="#287A4B" />
              ) : (abaLista === 'ativos' ? cardapios : cardapiosHistorico).length === 0 ? (
                <View style={styles.vazio}>
                  <Text style={styles.vazioTitulo}>
                    {abaLista === 'ativos'
                      ? 'Nenhum cardápio ativo'
                      : 'Nenhuma merenda no histórico'}
                  </Text>
                  <Text style={styles.vazioTexto}>
                    {abaLista === 'ativos'
                      ? 'Cadastre um cardápio para ele aparecer nesta área.'
                      : 'Quando o dia e o horário limite passarem, o cardápio aparecerá aqui automaticamente.'}
                  </Text>
                </View>
              ) : (
                (abaLista === 'ativos' ? cardapios : cardapiosHistorico).map((item) => {
                  const historico = abaLista === 'historico';
                  const resumo = resumoHistorico[item.id_cardapio];
                  const listaExpandida = cardapioExpandido === item.id_cardapio;

                  return (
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
                          Limite de confirmação: {item.horario_limite_confirmacao}
                        </Text>

                        {historico ? (
                          <View style={styles.resumoHistorico}>
                            {resumo ? (
                              <>
                                <Text style={styles.totalConfirmacoes}>
                                  {resumo.confirmaram} confirmaram
                                </Text>
                                <Text style={styles.totalNaoConfirmacoes}>
                                  {resumo.naoConfirmaram} não confirmaram
                                </Text>
                                <Text style={styles.contador}>
                                  Total considerado no fechamento: {resumo.totalAlunos} aluno(s)
                                </Text>
                              </>
                            ) : (
                              <>
                                <Text style={styles.totalConfirmacoes}>
                                  {resumoConfirmacoes[item.id_cardapio] || 0} confirmação(ões) registrada(s)
                                </Text>
                                <Text style={styles.semResultado}>
                                  Este cardápio já estava arquivado antes do registro histórico detalhado.
                                  As confirmações existentes continuam salvas, mas não há uma lista confiável
                                  dos alunos que não confirmaram.
                                </Text>
                              </>
                            )}
                          </View>
                        ) : (
                          <>
                            <Text style={styles.horario}>
                              Última atualização: {formatarDataHoraAtualizacao(item.atualizado_em)}
                            </Text>
                            <Text style={styles.totalConfirmacoes}>
                              {resumoConfirmacoes[item.id_cardapio] || 0} aluno(s) confirmaram até agora
                            </Text>
                          </>
                        )}
                      </View>

                      <View style={styles.areaConfirmacoes}>
                        <Pressable
                          style={styles.botaoConfirmacoes}
                          onPress={() => verConfirmacoes(item.id_cardapio, historico)}
                        >
                          <Text style={styles.textoBotaoConfirmacoes}>
                            {listaExpandida
                              ? 'Fechar lista'
                              : historico
                                ? 'Ver confirmados e não confirmados'
                                : 'Ver alunos confirmados'}
                          </Text>
                        </Pressable>

                        {listaExpandida && (
                          <View style={styles.listaConfirmacoes}>
                            {carregandoConfirmacoes ? (
                              <ActivityIndicator color="#287A4B" />
                            ) : historico ? (
                              resumo ? (
                                <>
                                  <Text style={styles.tituloResultado}>
                                    Confirmaram
                                  </Text>
                                  {alunosConfirmados.length === 0 ? (
                                    <Text style={styles.semConfirmacoes}>
                                      Nenhum aluno confirmou.
                                    </Text>
                                  ) : (
                                    alunosConfirmados.map((aluno) => (
                                      <View
                                        key={`sim-${aluno.id_aluno}`}
                                        style={styles.alunoConfirmado}
                                      >
                                        <View>
                                          <Text style={styles.nomeAluno}>{aluno.Nome}</Text>
                                          <Text style={styles.turmaAluno}>Turma: {aluno.Turma}</Text>
                                        </View>
                                        <Text style={styles.checkConfirmacao}>✓</Text>
                                      </View>
                                    ))
                                  )}

                                  <Text style={styles.tituloResultado}>
                                    Não confirmaram
                                  </Text>
                                  {alunosNaoConfirmaram.length === 0 ? (
                                    <Text style={styles.semConfirmacoes}>
                                      Todos os alunos considerados confirmaram.
                                    </Text>
                                  ) : (
                                    alunosNaoConfirmaram.map((aluno) => (
                                      <View
                                        key={`nao-${aluno.id_aluno}`}
                                        style={styles.alunoConfirmado}
                                      >
                                        <View>
                                          <Text style={styles.nomeAluno}>{aluno.Nome}</Text>
                                          <Text style={styles.turmaAluno}>Turma: {aluno.Turma}</Text>
                                        </View>
                                        <Text style={styles.xConfirmacao}>—</Text>
                                      </View>
                                    ))
                                  )}
                                </>
                              ) : (
                                <>
                                  <Text style={styles.tituloResultado}>
                                    Confirmaram (registro existente)
                                  </Text>
                                  {alunosConfirmados.length === 0 ? (
                                    <Text style={styles.semConfirmacoes}>
                                      Nenhuma confirmação registrada.
                                    </Text>
                                  ) : (
                                    alunosConfirmados.map((aluno) => (
                                      <View
                                        key={`antigo-${aluno.id_aluno}`}
                                        style={styles.alunoConfirmado}
                                      >
                                        <View>
                                          <Text style={styles.nomeAluno}>{aluno.Nome}</Text>
                                          <Text style={styles.turmaAluno}>Turma: {aluno.Turma}</Text>
                                        </View>
                                        <Text style={styles.checkConfirmacao}>✓</Text>
                                      </View>
                                    ))
                                  )}
                                  <Text style={styles.semResultado}>
                                    A lista de alunos que não confirmaram não foi registrada para este cardápio antigo.
                                  </Text>
                                </>
                              )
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
                                    <Text style={styles.nomeAluno}>{aluno.Nome}</Text>
                                    <Text style={styles.turmaAluno}>Turma: {aluno.Turma}</Text>
                                  </View>
                                  <Text style={styles.checkConfirmacao}>✓</Text>
                                </View>
                              ))
                            )}
                          </View>
                        )}
                      </View>

                      {!historico && (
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
                      )}
                    </View>
                  );
                })
              )}
            </View>
          </>
        )}
      </ScrollView>
      ) : (
        <FlatList
          data={abaLista === 'ativos' ? cardapios : cardapiosHistorico}
          keyExtractor={item => String(item.id_cardapio)}
          extraData={[abaLista, resumoHistorico, resumoConfirmacoes, cardapioExpandido, alunosConfirmados, alunosNaoConfirmaram, carregandoConfirmacoes]}
          style={{ flex: 1 }}
          contentContainerStyle={styles.conteudo}
          showsVerticalScrollIndicator={false}
          initialNumToRender={4}
          maxToRenderPerBatch={4}
          windowSize={5}
          updateCellsBatchingPeriod={50}
          removeClippedSubviews
          ListHeaderComponent={(
            <>
              <View style={styles.cabecalhoSecao}>
                <Text style={styles.tituloPagina}>Gerenciamento</Text>
                <Text style={styles.descricaoPagina}>
                  Organize os cardápios ativos e consulte os resultados anteriores.
                </Text>
              </View>

              <Pressable style={styles.botaoPrincipal} onPress={abrirNovoCardapio}>
                <Text style={styles.textoBotaoPrincipal}>＋ Novo cardápio</Text>
              </Pressable>

              <View style={styles.navegacaoLista}>
                <Pressable
                  style={[styles.botaoLista, abaLista === 'ativos' && styles.botaoListaSelecionado]}
                  onPress={() => {
                    setAbaLista('ativos');
                    setCardapioExpandido(null);
                    setAlunosConfirmados([]);
                    setAlunosNaoConfirmaram([]);
                  }}
                >
                  <Text style={[styles.textoLista, abaLista === 'ativos' && styles.textoListaSelecionado]}>
                    Ativos ({cardapios.length})
                  </Text>
                </Pressable>

                <Pressable
                  style={[styles.botaoLista, abaLista === 'historico' && styles.botaoListaSelecionado]}
                  onPress={() => {
                    setAbaLista('historico');
                    setCardapioExpandido(null);
                    setAlunosConfirmados([]);
                    setAlunosNaoConfirmaram([]);
                  }}
                >
                  <Text style={[styles.textoLista, abaLista === 'historico' && styles.textoListaSelecionado]}>
                    Histórico ({cardapiosHistorico.length})
                  </Text>
                </Pressable>
              </View>

              <View style={styles.areaLista}>
                <View style={styles.linhaTitulo}>
                  <View>
                    <Text style={styles.tituloSecao}>
                      {abaLista === 'ativos' ? 'Cardápios ativos' : 'Histórico da merenda'}
                    </Text>
                    <Text style={styles.contador}>
                      {abaLista === 'ativos'
                        ? 'Cardápios aguardando o encerramento do prazo'
                        : 'Cardápios encerrados com resultados preservados'}
                    </Text>
                  </View>
                  <Pressable onPress={() => carregarCardapios()}>
                    <Text style={styles.atualizar}>Atualizar</Text>
                  </Pressable>
                </View>
                {carregando && <ActivityIndicator size="large" color="#287A4B" />}
              </View>
            </>
          )}
          renderItem={({ item }) => {
            const historico = abaLista === 'historico';
            const resumo = resumoHistorico[item.id_cardapio];
            const listaExpandida = cardapioExpandido === item.id_cardapio;

            return (
              <View style={styles.cardCardapio}>
                {item.imagem_uri ? (
                  <Image source={{ uri: item.imagem_uri }} style={styles.imagemCardapio} />
                ) : null}

                <View style={styles.conteudoCard}>
                  <Text style={styles.dataCardapio}>{formatarData(item.data_cardapio)}</Text>
                  <Text style={styles.descricaoCardapio}>{item.descricao}</Text>
                  <Text style={styles.horario}>
                    Limite de confirmação: {item.horario_limite_confirmacao}
                  </Text>

                  {historico ? (
                    <View style={styles.resumoHistorico}>
                      {resumo ? (
                        <>
                          <Text style={styles.totalConfirmacoes}>{resumo.confirmaram} confirmaram</Text>
                          <Text style={styles.totalNaoConfirmacoes}>{resumo.naoConfirmaram} não confirmaram</Text>
                          <Text style={styles.contador}>
                            Total considerado no fechamento: {resumo.totalAlunos} aluno(s)
                          </Text>
                        </>
                      ) : (
                        <>
                          <Text style={styles.totalConfirmacoes}>
                            {resumoConfirmacoes[item.id_cardapio] || 0} confirmação(ões) registrada(s)
                          </Text>
                          <Text style={styles.semResultado}>
                            Este cardápio já estava arquivado antes do registro histórico detalhado.
                            As confirmações existentes continuam salvas, mas não há uma lista confiável
                            dos alunos que não confirmaram.
                          </Text>
                        </>
                      )}
                    </View>
                  ) : (
                    <>
                      <Text style={styles.horario}>
                        Última atualização: {formatarDataHoraAtualizacao(item.atualizado_em)}
                      </Text>
                      <Text style={styles.totalConfirmacoes}>
                        {resumoConfirmacoes[item.id_cardapio] || 0} aluno(s) confirmaram até agora
                      </Text>
                    </>
                  )}
                </View>

                <View style={styles.areaConfirmacoes}>
                  <Pressable
                    style={styles.botaoConfirmacoes}
                    onPress={() => verConfirmacoes(item.id_cardapio, historico)}
                  >
                    <Text style={styles.textoBotaoConfirmacoes}>
                      {listaExpandida
                        ? 'Fechar lista'
                        : historico
                          ? 'Ver confirmados e não confirmados'
                          : 'Ver alunos confirmados'}
                    </Text>
                  </Pressable>

                  {listaExpandida && (
                    <View style={styles.listaConfirmacoes}>
                      {carregandoConfirmacoes ? (
                        <ActivityIndicator color="#287A4B" />
                      ) : historico ? (
                        resumo ? (
                          <>
                            <Text style={styles.tituloResultado}>Confirmaram</Text>
                            {alunosConfirmados.length === 0 ? (
                              <Text style={styles.semConfirmacoes}>Nenhum aluno confirmou.</Text>
                            ) : (
                              alunosConfirmados.map(aluno => (
                                <View key={`sim-${aluno.id_aluno}`} style={styles.alunoConfirmado}>
                                  <View>
                                    <Text style={styles.nomeAluno}>{aluno.Nome}</Text>
                                    <Text style={styles.turmaAluno}>Turma: {aluno.Turma}</Text>
                                  </View>
                                  <Text style={styles.checkConfirmacao}>✓</Text>
                                </View>
                              ))
                            )}

                            <Text style={styles.tituloResultado}>Não confirmaram</Text>
                            {alunosNaoConfirmaram.length === 0 ? (
                              <Text style={styles.semConfirmacoes}>
                                Todos os alunos considerados confirmaram.
                              </Text>
                            ) : (
                              alunosNaoConfirmaram.map(aluno => (
                                <View key={`nao-${aluno.id_aluno}`} style={styles.alunoConfirmado}>
                                  <View>
                                    <Text style={styles.nomeAluno}>{aluno.Nome}</Text>
                                    <Text style={styles.turmaAluno}>Turma: {aluno.Turma}</Text>
                                  </View>
                                  <Text style={styles.xConfirmacao}>—</Text>
                                </View>
                              ))
                            )}
                          </>
                        ) : (
                          <>
                            <Text style={styles.tituloResultado}>Confirmaram (registro existente)</Text>
                            {alunosConfirmados.length === 0 ? (
                              <Text style={styles.semConfirmacoes}>Nenhuma confirmação registrada.</Text>
                            ) : (
                              alunosConfirmados.map(aluno => (
                                <View key={`antigo-${aluno.id_aluno}`} style={styles.alunoConfirmado}>
                                  <View>
                                    <Text style={styles.nomeAluno}>{aluno.Nome}</Text>
                                    <Text style={styles.turmaAluno}>Turma: {aluno.Turma}</Text>
                                  </View>
                                  <Text style={styles.checkConfirmacao}>✓</Text>
                                </View>
                              ))
                            )}
                            <Text style={styles.semResultado}>
                              A lista de alunos que não confirmaram não foi registrada para este cardápio antigo.
                            </Text>
                          </>
                        )
                      ) : alunosConfirmados.length === 0 ? (
                        <Text style={styles.semConfirmacoes}>Nenhum aluno confirmou ainda.</Text>
                      ) : (
                        alunosConfirmados.map(aluno => (
                          <View key={aluno.id_aluno} style={styles.alunoConfirmado}>
                            <View>
                              <Text style={styles.nomeAluno}>{aluno.Nome}</Text>
                              <Text style={styles.turmaAluno}>Turma: {aluno.Turma}</Text>
                            </View>
                            <Text style={styles.checkConfirmacao}>✓</Text>
                          </View>
                        ))
                      )}
                    </View>
                  )}
                </View>

                {!historico && (
                  <View style={styles.acoes}>
                    <Pressable style={styles.botaoEditar} onPress={() => editarCardapio(item)}>
                      <Text style={styles.textoAcao}>Editar</Text>
                    </Pressable>
                    <Pressable style={styles.botaoExcluir} onPress={() => confirmarExclusao(item.id_cardapio)}>
                      <Text style={styles.textoAcao}>Excluir</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          }}
          ListEmptyComponent={!carregando ? (
            <View style={styles.vazio}>
              <Text style={styles.vazioTitulo}>
                {abaLista === 'ativos' ? 'Nenhum cardápio ativo' : 'Nenhuma merenda no histórico'}
              </Text>
              <Text style={styles.vazioTexto}>
                {abaLista === 'ativos'
                  ? 'Cadastre um cardápio para ele aparecer nesta área.'
                  : 'Quando o dia e o horário limite passarem, o cardápio aparecerá aqui automaticamente.'}
              </Text>
            </View>
          ) : null}
        />
      )}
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
  navegacaoLista: {
    flexDirection: 'row',
    backgroundColor: '#E7F0E8',
    borderRadius: 12,
    padding: 4,
    marginTop: 20,
    marginBottom: 18,
  },
  botaoLista: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 9,
    alignItems: 'center',
  },
  botaoListaSelecionado: {
    backgroundColor: '#287A4B',
  },
  textoLista: {
    color: '#526257',
    fontWeight: '700',
    fontSize: 13,
  },
  textoListaSelecionado: {
    color: '#FFFFFF',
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
  resumoHistorico: {
    marginTop: 13,
    padding: 12,
    backgroundColor: '#F0F7F1',
    borderRadius: 10,
    gap: 5,
  },
  totalNaoConfirmacoes: {
    color: '#A66B16',
    fontSize: 14,
    fontWeight: 'bold',
  },
  semResultado: {
    color: '#8A5B20',
    fontSize: 12,
    lineHeight: 18,
  },
  tituloResultado: {
    color: '#174B36',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 7,
  },
  xConfirmacao: {
    color: '#A66B16',
    fontSize: 21,
    fontWeight: 'bold',
  },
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
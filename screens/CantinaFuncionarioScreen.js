import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { getDatabase } from '../database/database';

const VERDE = '#287A4B';
const VERDE_ESCURO = '#174B36';
const VERDE_CLARO = '#EAF5ED';
const FUNDO = '#F3F8F4';
const CINZA = '#68756C';
const BRANCO = '#FFFFFF';

const FILTROS_PEDIDOS = [
  { id: 'TODOS', nome: 'Todos' },
  { id: 'PENDENTE', nome: 'Pendentes' },
  { id: 'PREPARANDO', nome: 'Preparando' },
];

function formatarPreco(valor) {
  return `R$ ${Number(valor || 0).toFixed(2).replace('.', ',')}`;
}

function formatarEntradaMoeda(centavos) {
  if (!centavos) return '';

  return (Number(centavos) / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatarDataHora(valor) {
  if (!valor) return 'Data não informada';

  const data = new Date(String(valor).replace(' ', 'T'));

  if (Number.isNaN(data.getTime())) return String(valor);

  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatarDataCurta(valor) {
  if (!valor) return '--/--/----';

  const data = new Date(String(valor).replace(' ', 'T'));

  if (Number.isNaN(data.getTime())) return String(valor);

  return data.toLocaleDateString('pt-BR');
}

function nomeStatus(status) {
  switch (status) {
    case 'PENDENTE':
      return 'Pendente';
    case 'PREPARANDO':
      return 'Preparando';
    case 'PRONTO':
      return 'Pronto';
    case 'CANCELADO':
      return 'Cancelado';
    default:
      return status || 'Indefinido';
  }
}

function corStatus(status) {
  switch (status) {
    case 'PENDENTE':
      return { fundo: '#FFF3DF', texto: '#A66B16' };
    case 'PREPARANDO':
      return { fundo: '#E8EEFF', texto: '#405DAD' };
    case 'PRONTO':
      return { fundo: '#E4F5E8', texto: '#287A4B' };
    case 'CANCELADO':
      return { fundo: '#FCE8E8', texto: '#B83232' };
    default:
      return { fundo: '#EEEEEE', texto: '#555555' };
  }
}

function situacaoEstoque(quantidade) {
  const total = Number(quantidade || 0);

  if (total <= 0) {
    return {
      nome: 'Sem estoque',
      texto: '#B83232',
      fundo: '#FCE8E8',
      icone: 'alert-circle-outline',
    };
  }

  if (total <= 5) {
    return {
      nome: 'Estoque baixo',
      texto: '#A66B16',
      fundo: '#FFF3DF',
      icone: 'alert-outline',
    };
  }

  return {
    nome: 'Estoque normal',
    texto: VERDE,
    fundo: VERDE_CLARO,
    icone: 'check-circle-outline',
  };
}

function Cartao({ children, estilo }) {
  return <View style={[styles.cartao, estilo]}>{children}</View>;
}

function BotaoAba({ id, texto, icone, abaAtual, onPress }) {
  const selecionado = abaAtual === id;

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.botaoAba,
        selecionado && styles.botaoAbaSelecionado,
      ]}
    >
      <MaterialCommunityIcons
        name={icone}
        size={21}
        color={selecionado ? VERDE : '#89938B'}
      />
      <Text
        style={[
          styles.textoAba,
          selecionado && styles.textoAbaSelecionado,
        ]}
      >
        {texto}
      </Text>
    </Pressable>
  );
}

function CartaoPedido({
  pedido,
  historico = false,
  expandido,
  itens,
  carregandoItens,
  onDetalhes,
  onPreparar,
  onPronto,
}) {
  const cores = corStatus(pedido.status);

  return (
    <Cartao>
      <View style={styles.linhaPedido}>
        <View style={{ flex: 1 }}>
          <Text style={styles.codigoPedido}>
            Pedido #{pedido.id_pedido}
          </Text>
          <Text style={styles.nomeAluno}>
            {pedido.nome_aluno || 'Aluno'}
          </Text>
          <Text style={styles.turmaAluno}>
            Turma: {pedido.turma_aluno || 'Não informada'}
          </Text>
        </View>

        <View style={[styles.etiquetaStatus, { backgroundColor: cores.fundo }]}>
          <Text style={{ color: cores.texto, fontWeight: 'bold', fontSize: 11 }}>
            {nomeStatus(pedido.status)}
          </Text>
        </View>
      </View>

      <View style={styles.divisor} />

      <View style={styles.linhaInformacao}>
        <Text style={styles.textoPequeno}>Data do pedido</Text>
        <Text style={styles.valorInformacao}>
          {formatarDataHora(pedido.data_hora_pedido)}
        </Text>
      </View>

      <View style={styles.linhaInformacao}>
        <Text style={styles.textoPequeno}>Quantidade de itens</Text>
        <Text style={styles.valorInformacao}>
          {pedido.quantidade_itens}
        </Text>
      </View>

      <View style={styles.linhaInformacao}>
        <Text style={styles.textoPequeno}>Valor total</Text>
        <Text style={styles.valorTotal}>
          {formatarPreco(pedido.valor_total)}
        </Text>
      </View>

      <Pressable style={styles.botaoDetalhes} onPress={onDetalhes}>
        <MaterialCommunityIcons
          name="receipt-text-outline"
          size={18}
          color={VERDE}
        />
        <Text style={styles.textoBotaoDetalhes}>
          {expandido ? 'Fechar detalhes' : 'Ver itens do pedido'}
        </Text>
        <MaterialCommunityIcons
          name={expandido ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={VERDE}
        />
      </Pressable>

      {expandido && (
        <View style={styles.areaItens}>
          {carregandoItens ? (
            <ActivityIndicator color={VERDE} />
          ) : itens.length === 0 ? (
            <Text style={styles.textoPequeno}>
              Nenhum item encontrado.
            </Text>
          ) : (
            itens.map(item => (
              <View key={item.id_item} style={styles.itemPedido}>
                <Text style={styles.itemPedidoNome}>
                  {item.quantidade}x {item.Nome}
                </Text>
                <Text style={styles.itemPedidoPreco}>
                  {formatarPreco(Number(item.Preco) * item.quantidade)}
                </Text>
              </View>
            ))
          )}
        </View>
      )}

      {!historico && pedido.status === 'PENDENTE' && (
        <Pressable style={styles.botaoPreparar} onPress={onPreparar}>
          <MaterialCommunityIcons
            name="chef-hat"
            size={19}
            color={BRANCO}
          />
          <Text style={styles.textoBotaoAcao}>Iniciar preparo</Text>
        </Pressable>
      )}

      {!historico && pedido.status === 'PREPARANDO' && (
        <Pressable style={styles.botaoPronto} onPress={onPronto}>
          <MaterialCommunityIcons
            name="check-circle-outline"
            size={19}
            color={BRANCO}
          />
          <Text style={styles.textoBotaoAcao}>Marcar como pronto</Text>
        </Pressable>
      )}

      {pedido.status === 'PRONTO' && (
        <View style={styles.avisoPronto}>
          <MaterialCommunityIcons
            name="check-circle"
            size={18}
            color={VERDE}
          />
          <Text style={styles.textoAvisoPronto}>
            Pedido pronto para retirada e pagamento presencial.
          </Text>
        </View>
      )}
    </Cartao>
  );
}

export default function CantinaFuncionarioScreen({ usuario, onSair }) {
  const [aba, setAba] = useState('estoque');
  const [telaEstoque, setTelaEstoque] = useState('lista');

  const [produtos, setProdutos] = useState([]);
  const [pedidos, setPedidos] = useState([]);

  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [filtroPedido, setFiltroPedido] = useState('TODOS');
  const [busca, setBusca] = useState('');

  const [idEdicao, setIdEdicao] = useState(null);
  const [nome, setNome] = useState('');
  const [preco, setPreco] = useState('');
  const [estoque, setEstoque] = useState('');
  const [imagemUri, setImagemUri] = useState('');

  const [pedidoExpandido, setPedidoExpandido] = useState(null);
  const [itensPedido, setItensPedido] = useState({});
  const [carregandoItens, setCarregandoItens] = useState(false);

  async function carregarDados() {
    try {
      setAtualizando(true);

      const db = await getDatabase();

      const listaProdutos = await db.getAllAsync(`
        SELECT *
        FROM ProdutoCantina
        ORDER BY Nome COLLATE NOCASE;
      `);

      const listaPedidos = await db.getAllAsync(`
        SELECT
          P.id_pedido,
          P.id_aluno,
          P.data_hora_pedido,
          P.status,
          A.Nome AS nome_aluno,
          A.Turma AS turma_aluno,
          COUNT(IP.id_item) AS quantidade_itens,
          COALESCE(SUM(IP.quantidade * PC.Preco), 0) AS valor_total
        FROM Pedido P
        INNER JOIN Aluno A
          ON A.id_aluno = P.id_aluno
        LEFT JOIN ItemPedido IP
          ON IP.id_pedido = P.id_pedido
        LEFT JOIN ProdutoCantina PC
          ON PC.id_produto = IP.id_produto
        GROUP BY
          P.id_pedido,
          P.id_aluno,
          P.data_hora_pedido,
          P.status,
          A.Nome,
          A.Turma
        ORDER BY P.id_pedido DESC;
      `);

      setProdutos(listaProdutos);
      setPedidos(listaPedidos);
    } catch (erro) {
      console.log('Erro ao carregar Cantina:', erro);
      Alert.alert(
        'Erro',
        'Não foi possível carregar os produtos e pedidos da Cantina.'
      );
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  function limparFormulario() {
    setIdEdicao(null);
    setNome('');
    setPreco('');
    setEstoque('');
    setImagemUri('');
  }

  function abrirCadastro() {
    limparFormulario();
    setTelaEstoque('formulario');
  }

  function cancelarCadastro() {
    limparFormulario();
    setTelaEstoque('lista');
  }

  async function selecionarImagem() {
    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        allowsMultipleSelection: false,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!resultado.canceled && resultado.assets?.length > 0) {
        setImagemUri(resultado.assets[0].uri);
      }
    } catch (erro) {
      console.log('Erro ao selecionar imagem:', erro);
      Alert.alert(
        'Erro ao abrir galeria',
        'Não foi possível selecionar a imagem. Verifique se o expo-image-picker está instalado corretamente.'
      );
    }
  }

  function editarProduto(produto) {
    setIdEdicao(produto.id_produto);
    setNome(produto.Nome || '');
    setPreco(String(Math.round(Number(produto.Preco ?? 0) * 100)));
    setEstoque(String(produto.Quantidade_estoque ?? ''));
    setImagemUri(produto.imagem_uri || '');
    setAba('estoque');
    setTelaEstoque('formulario');
  }

  async function salvarProduto() {
    const nomeLimpo = nome.trim();
    const precoNumero = Number(preco || 0) / 100;
    const estoqueNumero = Number(estoque);

    if (!nomeLimpo) {
      Alert.alert('Campo obrigatório', 'Informe o nome do produto.');
      return;
    }

    if (
      preco.trim() === '' ||
      !Number.isFinite(precoNumero) ||
      precoNumero < 0
    ) {
      Alert.alert('Preço inválido', 'Informe um preço válido.');
      return;
    }

    if (
      estoque.trim() === '' ||
      !Number.isInteger(estoqueNumero) ||
      estoqueNumero < 0
    ) {
      Alert.alert(
        'Estoque inválido',
        'Informe uma quantidade inteira igual ou maior que zero.'
      );
      return;
    }

    try {
      setSalvando(true);

      const db = await getDatabase();

      if (idEdicao) {
        await db.runAsync(
          `UPDATE ProdutoCantina
           SET Nome = ?,
               Preco = ?,
               Quantidade_estoque = ?,
               imagem_uri = ?
           WHERE id_produto = ?;`,
          [
            nomeLimpo,
            precoNumero,
            estoqueNumero,
            imagemUri || null,
            idEdicao,
          ]
        );

        Alert.alert('Produto atualizado', 'As alterações foram salvas.');
      } else {
        await db.runAsync(
          `INSERT INTO ProdutoCantina
           (Nome, Preco, Quantidade_estoque, imagem_uri)
           VALUES (?, ?, ?, ?);`,
          [
            nomeLimpo,
            precoNumero,
            estoqueNumero,
            imagemUri || null,
          ]
        );

        Alert.alert(
          'Produto cadastrado',
          'O produto foi adicionado à Cantina.'
        );
      }

      limparFormulario();
      setTelaEstoque('lista');
      await carregarDados();
    } catch (erro) {
      console.log('Erro ao salvar produto:', erro);
      Alert.alert('Erro', 'Não foi possível salvar o produto.');
    } finally {
      setSalvando(false);
    }
  }

  function confirmarExclusao(produto) {
    Alert.alert(
      'Excluir produto',
      `Deseja realmente excluir "${produto.Nome}"?`,
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const db = await getDatabase();

              await db.runAsync(
                `DELETE FROM ProdutoCantina
                 WHERE id_produto = ?;`,
                [produto.id_produto]
              );

              Alert.alert('Produto excluído', 'O produto foi removido.');
              await carregarDados();
            } catch (erro) {
              console.log('Erro ao excluir produto:', erro);
              Alert.alert(
                'Não foi possível excluir',
                'Este produto já está vinculado a um pedido. Mantenha o registro para preservar o histórico.'
              );
            }
          },
        },
      ]
    );
  }

  async function carregarItensDoPedido(idPedido) {
    if (itensPedido[idPedido]) {
      setPedidoExpandido(
        pedidoExpandido === idPedido ? null : idPedido
      );
      return;
    }

    try {
      setCarregandoItens(true);

      const db = await getDatabase();

      const itens = await db.getAllAsync(
        `SELECT
           IP.id_item,
           IP.quantidade,
           PC.Nome,
           PC.Preco,
           PC.imagem_uri
         FROM ItemPedido IP
         INNER JOIN ProdutoCantina PC
           ON PC.id_produto = IP.id_produto
         WHERE IP.id_pedido = ?
         ORDER BY PC.Nome;`,
        [idPedido]
      );

      setItensPedido(atual => ({
        ...atual,
        [idPedido]: itens,
      }));

      setPedidoExpandido(idPedido);
    } catch (erro) {
      console.log('Erro ao carregar itens:', erro);
      Alert.alert('Erro', 'Não foi possível consultar os itens do pedido.');
    } finally {
      setCarregandoItens(false);
    }
  }

  async function atualizarStatusPedido(pedido, novoStatus) {
    const db = await getDatabase();

    try {
      await db.withTransactionAsync(async () => {
        const atual = await db.getFirstAsync(
          `SELECT status
           FROM Pedido
           WHERE id_pedido = ?;`,
          [pedido.id_pedido]
        );

        if (!atual) {
          throw new Error('Pedido não encontrado.');
        }

        if (atual.status !== 'PENDENTE' && atual.status !== 'PREPARANDO') {
          throw new Error(
            'Este pedido não pode mais ter o status alterado.'
          );
        }

        if (
          atual.status === 'PENDENTE' &&
          novoStatus !== 'PREPARANDO'
        ) {
          throw new Error('Inicie o preparo antes de concluir o pedido.');
        }

        if (
          atual.status === 'PREPARANDO' &&
          novoStatus !== 'PRONTO'
        ) {
          throw new Error('Finalize o preparo para marcar como pronto.');
        }

        await db.runAsync(
          `UPDATE Pedido
           SET status = ?
           WHERE id_pedido = ?;`,
          [novoStatus, pedido.id_pedido]
        );
      });

      Alert.alert(
        'Pedido atualizado',
        `O pedido #${pedido.id_pedido} agora está: ${nomeStatus(novoStatus)}.`
      );

      await carregarDados();
    } catch (erro) {
      console.log('Erro ao atualizar pedido:', erro);
      Alert.alert('Não foi possível atualizar', erro.message);
    }
  }

  function confirmarAcaoPedido(pedido, novoStatus) {
    const mensagem =
      novoStatus === 'PREPARANDO'
        ? `Deseja iniciar o preparo do pedido #${pedido.id_pedido}?`
        : `Confirma que o pedido #${pedido.id_pedido} está pronto para retirada?`;

    Alert.alert(
      novoStatus === 'PREPARANDO' ? 'Iniciar preparo' : 'Pedido pronto',
      mensagem,
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: () => atualizarStatusPedido(pedido, novoStatus),
        },
      ]
    );
  }

  const produtosFiltrados = produtos.filter(produto =>
    String(produto.Nome || '')
      .toLowerCase()
      .includes(busca.trim().toLowerCase())
  );

  // PEDIDOS: somente pedidos que ainda estão em andamento.
  // PRONTO e CANCELADO ficam exclusivamente no Histórico.
  const pedidosFiltrados = pedidos.filter(pedido => {
    const estaEmAndamento =
      pedido.status === 'PENDENTE' ||
      pedido.status === 'PREPARANDO';

    if (!estaEmAndamento) {
      return false;
    }

    if (filtroPedido === 'TODOS') {
      return true;
    }

    return pedido.status === filtroPedido;
  });

  // HISTÓRICO: pedidos finalizados ou cancelados.
  const pedidosHistorico = pedidos.filter(
    pedido =>
      pedido.status === 'CANCELADO' ||
      pedido.status === 'PRONTO'
  );

  const totalProdutos = produtos.length;

  const produtosEstoqueBaixo = produtos.filter(produto => {
    const quantidade = Number(produto.Quantidade_estoque || 0);
    return quantidade > 0 && quantidade <= 5;
  }).length;

  const produtosSemEstoque = produtos.filter(
    produto => Number(produto.Quantidade_estoque || 0) <= 0
  ).length;

  if (!usuario?.id_funcionario) {
    return (
      <View style={styles.telaCentralizada}>
        <MaterialCommunityIcons
          name="account-alert-outline"
          size={55}
          color={VERDE}
        />
        <Text style={styles.tituloErro}>
          Funcionário não identificado
        </Text>
        <Text style={styles.textoErro}>
          Saia e entre novamente para carregar sua conta.
        </Text>
        <Pressable style={styles.botaoPrincipal} onPress={onSair}>
          <Text style={styles.textoBotaoPrincipal}>Voltar ao login</Text>
        </Pressable>
      </View>
    );
  }

  if (carregando) {
    return (
      <View style={styles.telaCentralizada}>
        <ActivityIndicator size="large" color={VERDE} />
        <Text style={styles.textoCarregando}>
          Carregando área da Cantina...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.tela}>
      <View style={styles.topo}>
        <View style={{ flex: 1 }}>
          <Text style={styles.marca}>NUTRISCHOOL</Text>
          <Text style={styles.tituloTopo}>Área da Cantina</Text>
          <Text style={styles.subtituloTopo}>
            Olá, {usuario?.Nome || 'Funcionário'}!
          </Text>
        </View>

        <Pressable style={styles.botaoSair} onPress={onSair}>
          <MaterialCommunityIcons
            name="logout"
            size={20}
            color={VERDE_ESCURO}
          />
        </Pressable>
      </View>

      <View style={styles.navegacao}>
        <BotaoAba
          id="estoque"
          texto="Estoque"
          icone="cube-outline"
          abaAtual={aba}
          onPress={() => {
            setAba('estoque');
            setTelaEstoque('lista');
          }}
        />
        <BotaoAba
          id="pedidos"
          texto="Pedidos"
          icone="clipboard-list-outline"
          abaAtual={aba}
          onPress={() => setAba('pedidos')}
        />
        <BotaoAba
          id="historico"
          texto="Histórico"
          icone="history"
          abaAtual={aba}
          onPress={() => setAba('historico')}
        />
      </View>

      {aba === 'estoque' && telaEstoque === 'lista' ? (
        <FlatList
          data={produtosFiltrados}
          keyExtractor={produto => String(produto.id_produto)}
          style={{ flex: 1 }}
          contentContainerStyle={styles.conteudo}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="none"
          removeClippedSubviews
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
          updateCellsBatchingPeriod={50}
          ListHeaderComponent={(
            <>
              {atualizando && (
                <View style={styles.avisoAtualizacao}>
                  <ActivityIndicator size="small" color={VERDE} />
                  <Text style={styles.textoPequeno}>
                    Atualizando informações...
                  </Text>
                </View>
              )}

              <View style={styles.cabecalhoSecao}>
                <Text style={styles.tituloSecao}>Controle de estoque</Text>
                <Text style={styles.descricaoSecao}>
                  Gerencie os produtos disponíveis na Cantina.
                </Text>
              </View>

              <View style={styles.resumo}>
                <View style={styles.resumoItem}>
                  <MaterialCommunityIcons name="food" size={22} color={VERDE} />
                  <Text style={styles.resumoNumero}>{totalProdutos}</Text>
                  <Text style={styles.resumoLegenda}>Produtos</Text>
                </View>

                <View style={styles.linhaResumo} />

                <View style={styles.resumoItem}>
                  <MaterialCommunityIcons name="alert-outline" size={22} color="#B87928" />
                  <Text style={[styles.resumoNumero, { color: '#A66B16' }]}>
                    {produtosEstoqueBaixo}
                  </Text>
                  <Text style={styles.resumoLegenda}>Estoque baixo</Text>
                </View>

                <View style={styles.linhaResumo} />

                <View style={styles.resumoItem}>
                  <MaterialCommunityIcons name="alert-circle-outline" size={22} color="#B83232" />
                  <Text style={[styles.resumoNumero, { color: '#B83232' }]}>
                    {produtosSemEstoque}
                  </Text>
                  <Text style={styles.resumoLegenda}>Sem estoque</Text>
                </View>
              </View>

              <Pressable style={styles.botaoAdicionar} onPress={abrirCadastro}>
                <MaterialCommunityIcons name="plus-circle-outline" size={21} color={BRANCO} />
                <Text style={styles.textoBotaoAdicionar}>Adicionar novo produto</Text>
              </Pressable>

              <View style={styles.linhaTituloLista}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tituloCartao}>Produtos cadastrados</Text>
                  <Text style={styles.textoPequeno}>
                    {produtos.length} produto(s) cadastrado(s)
                  </Text>
                </View>

                <Pressable onPress={carregarDados}>
                  <MaterialCommunityIcons name="refresh" size={23} color={VERDE} />
                </Pressable>
              </View>

              <View style={styles.buscaContainer}>
                <MaterialCommunityIcons name="magnify" size={20} color={CINZA} />
                <TextInput
                  style={styles.inputBusca}
                  value={busca}
                  onChangeText={setBusca}
                  placeholder="Buscar produto..."
                  placeholderTextColor="#89958C"
                />
                {busca.length > 0 && (
                  <Pressable onPress={() => setBusca('')}>
                    <MaterialCommunityIcons name="close-circle" size={19} color={CINZA} />
                  </Pressable>
                )}
              </View>
            </>
          )}
          renderItem={({ item: produto }) => {
            const situacao = situacaoEstoque(produto.Quantidade_estoque);

            return (
              <Cartao>
                <View style={styles.linhaProduto}>
                  {produto.imagem_uri ? (
                    <Image source={{ uri: produto.imagem_uri }} style={styles.imagemProduto} />
                  ) : (
                    <View style={styles.imagemProdutoVazia}>
                      <MaterialCommunityIcons name="food-outline" size={30} color={VERDE} />
                    </View>
                  )}

                  <View style={{ flex: 1 }}>
                    <Text style={styles.nomeProduto}>{produto.Nome}</Text>
                    <Text style={styles.precoProduto}>{formatarPreco(produto.Preco)}</Text>
                    <Text style={styles.estoqueProduto}>
                      Estoque: {produto.Quantidade_estoque} unidade(s)
                    </Text>

                    <View style={[styles.etiquetaEstoque, { backgroundColor: situacao.fundo }]}>
                      <MaterialCommunityIcons name={situacao.icone} size={14} color={situacao.texto} />
                      <Text style={[styles.textoEtiquetaEstoque, { color: situacao.texto }]}>
                        {situacao.nome}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.acoesProduto}>
                  <Pressable style={styles.botaoEditar} onPress={() => editarProduto(produto)}>
                    <MaterialCommunityIcons name="pencil-outline" size={17} color={VERDE} />
                    <Text style={styles.textoBotaoEditar}>Editar</Text>
                  </Pressable>

                  <Pressable style={styles.botaoExcluir} onPress={() => confirmarExclusao(produto)}>
                    <MaterialCommunityIcons name="delete-outline" size={17} color="#B83232" />
                    <Text style={styles.textoBotaoExcluir}>Excluir</Text>
                  </Pressable>
                </View>
              </Cartao>
            );
          }}
          ListEmptyComponent={(
            <View style={styles.vazio}>
              <MaterialCommunityIcons name="package-variant" size={42} color="#AAB8AC" />
              <Text style={styles.vazioTitulo}>Nenhum produto encontrado</Text>
              <Text style={styles.textoPequeno}>
                Cadastre um produto ou altere sua busca.
              </Text>
            </View>
          )}
          ListFooterComponent={(
            <Pressable style={styles.botaoAtualizar} onPress={carregarDados}>
              <MaterialCommunityIcons name="refresh" size={18} color={VERDE} />
              <Text style={styles.textoBotaoAtualizar}>Atualizar informações</Text>
            </Pressable>
          )}
        />
      ) : aba === 'pedidos' ? (
        <FlatList
          data={pedidosFiltrados}
          keyExtractor={pedido => String(pedido.id_pedido)}
          style={{ flex: 1 }}
          contentContainerStyle={styles.conteudo}
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
          updateCellsBatchingPeriod={50}
          removeClippedSubviews
          ListHeaderComponent={(
            <>
              {atualizando && (
                <View style={styles.avisoAtualizacao}>
                  <ActivityIndicator size="small" color={VERDE} />
                  <Text style={styles.textoPequeno}>Atualizando informações...</Text>
                </View>
              )}

              <View style={styles.cabecalhoSecao}>
                <Text style={styles.tituloSecao}>Pedidos da Cantina</Text>
                <Text style={styles.descricaoSecao}>
                  Acompanhe os pedidos e atualize o preparo.
                </Text>
              </View>

              <View style={styles.filtros}>
                {FILTROS_PEDIDOS.map(filtro => {
                  const selecionado = filtroPedido === filtro.id;
                  return (
                    <Pressable
                      key={filtro.id}
                      onPress={() => setFiltroPedido(filtro.id)}
                      style={[styles.filtro, selecionado && styles.filtroSelecionado]}
                    >
                      <Text style={[styles.textoFiltro, selecionado && styles.textoFiltroSelecionado]}>
                        {filtro.nome}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
          renderItem={({ item: pedido }) => (
            <CartaoPedido
              pedido={pedido}
              expandido={pedidoExpandido === pedido.id_pedido}
              itens={itensPedido[pedido.id_pedido] || []}
              carregandoItens={carregandoItens}
              onDetalhes={() => carregarItensDoPedido(pedido.id_pedido)}
              onPreparar={() => confirmarAcaoPedido(pedido, 'PREPARANDO')}
              onPronto={() => confirmarAcaoPedido(pedido, 'PRONTO')}
            />
          )}
          ListEmptyComponent={(
            <View style={styles.vazio}>
              <MaterialCommunityIcons name="clipboard-text-outline" size={43} color="#AAB8AC" />
              <Text style={styles.vazioTitulo}>Nenhum pedido nesta categoria</Text>
              <Text style={styles.textoPequeno}>
                Os novos pedidos dos alunos aparecerão aqui.
              </Text>
            </View>
          )}
          ListFooterComponent={(
            <Pressable style={styles.botaoAtualizar} onPress={carregarDados}>
              <MaterialCommunityIcons name="refresh" size={18} color={VERDE} />
              <Text style={styles.textoBotaoAtualizar}>Atualizar informações</Text>
            </Pressable>
          )}
        />
      ) : aba === 'historico' ? (
        <FlatList
          data={pedidosHistorico}
          keyExtractor={pedido => String(pedido.id_pedido)}
          extraData={[pedidoExpandido, itensPedido, carregandoItens]}
          style={[{ flex: 1 }, styles.tabela]}
          contentContainerStyle={{ padding: 0 }}
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
          updateCellsBatchingPeriod={50}
          removeClippedSubviews
          ListHeaderComponent={(
            <>
              {atualizando && (
                <View style={styles.avisoAtualizacao}>
                  <ActivityIndicator size="small" color={VERDE} />
                  <Text style={styles.textoPequeno}>Atualizando informações...</Text>
                </View>
              )}

              <View style={styles.cabecalhoSecao}>
                <Text style={styles.tituloSecao}>Histórico de pedidos</Text>
                <Text style={styles.descricaoSecao}>
                  Consulte os pedidos prontos e cancelados.
                </Text>
              </View>

              <View style={styles.tabelaCabecalho}>
                  <Text style={[styles.tabelaTitulo, styles.colunaData]}>Data</Text>
                  <Text style={[styles.tabelaTitulo, styles.colunaNome]}>Nome</Text>
                  <Text style={[styles.tabelaTitulo, styles.colunaValor]}>Valor</Text>
                <Text style={[styles.tabelaTitulo, styles.colunaEstado]}>Estado</Text>
              </View>
            </>
          )}
          renderItem={({ item: pedido }) => {
            const cores = corStatus(pedido.status);
            return (
              <Pressable
                style={styles.tabelaLinha}
                onPress={() => carregarItensDoPedido(pedido.id_pedido)}
              >
                <View style={styles.colunaData}>
                  <Text style={styles.tabelaTexto}>{formatarDataCurta(pedido.data_hora_pedido)}</Text>
                  <Text style={styles.tabelaSubtexto}>#{pedido.id_pedido}</Text>
                </View>
                <View style={styles.colunaNome}>
                  <Text style={styles.tabelaNome} numberOfLines={2}>{pedido.nome_aluno || 'Aluno'}</Text>
                  <Text style={styles.tabelaSubtexto} numberOfLines={1}>{pedido.turma_aluno || 'Sem turma'}</Text>
                </View>
                <Text style={[styles.tabelaValor, styles.colunaValor]}>
                  {formatarPreco(pedido.valor_total)}
                </Text>
                <View style={styles.colunaEstado}>
                  <View style={[styles.tabelaStatus, { backgroundColor: cores.fundo }]}>
                    <Text style={[styles.tabelaStatusTexto, { color: cores.texto }]}>
                      {nomeStatus(pedido.status)}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={(
            <View style={styles.vazio}>
              <MaterialCommunityIcons name="history" size={43} color="#AAB8AC" />
              <Text style={styles.vazioTitulo}>Histórico vazio</Text>
              <Text style={styles.textoPequeno}>
                Os pedidos concluídos ou cancelados aparecerão aqui.
              </Text>
            </View>
          )}
          ListFooterComponent={(
            <>
              <Text style={styles.ajudaHistorico}>
                Toque em um pedido para consultar seus itens.
              </Text>

              {pedidoExpandido !== null && pedidosHistorico.some(pedido => pedido.id_pedido === pedidoExpandido) && (
                <Cartao>
                  <View style={styles.linhaTituloLista}>
                    <Text style={styles.tituloCartao}>Itens do pedido #{pedidoExpandido}</Text>
                    <Pressable onPress={() => setPedidoExpandido(null)}>
                      <MaterialCommunityIcons name="close" size={21} color={CINZA} />
                    </Pressable>
                  </View>
                  {carregandoItens ? (
                    <ActivityIndicator color={VERDE} />
                  ) : (itensPedido[pedidoExpandido] || []).length === 0 ? (
                    <Text style={styles.textoPequeno}>Nenhum item encontrado.</Text>
                  ) : (
                    (itensPedido[pedidoExpandido] || []).map(item => (
                      <View key={item.id_item} style={styles.itemPedido}>
                        <Text style={styles.itemPedidoNome}>{item.quantidade}x {item.Nome}</Text>
                        <Text style={styles.itemPedidoPreco}>
                          {formatarPreco(Number(item.Preco) * item.quantidade)}
                        </Text>
                      </View>
                    ))
                  )}
                </Cartao>
              )}

              <Pressable style={styles.botaoAtualizar} onPress={carregarDados}>
                <MaterialCommunityIcons name="refresh" size={18} color={VERDE} />
                <Text style={styles.textoBotaoAtualizar}>Atualizar informações</Text>
              </Pressable>
            </>
          )}
        />
      ) : (
      <ScrollView
        contentContainerStyle={styles.conteudo}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="none"
        removeClippedSubviews={false}
      >
        {atualizando && (
          <View style={styles.avisoAtualizacao}>
            <ActivityIndicator size="small" color={VERDE} />
            <Text style={styles.textoPequeno}>
              Atualizando informações...
            </Text>
          </View>
        )}

        {/* ESTOQUE */}
        {aba === 'estoque' && telaEstoque === 'lista' && (
          <>
            <View style={styles.cabecalhoSecao}>
              <Text style={styles.tituloSecao}>Controle de estoque</Text>
              <Text style={styles.descricaoSecao}>
                Gerencie os produtos disponíveis na Cantina.
              </Text>
            </View>

            <View style={styles.resumo}>
              <View style={styles.resumoItem}>
                <MaterialCommunityIcons
                  name="food"
                  size={22}
                  color={VERDE}
                />
                <Text style={styles.resumoNumero}>{totalProdutos}</Text>
                <Text style={styles.resumoLegenda}>Produtos</Text>
              </View>

              <View style={styles.linhaResumo} />

              <View style={styles.resumoItem}>
                <MaterialCommunityIcons
                  name="alert-outline"
                  size={22}
                  color="#B87928"
                />
                <Text style={[styles.resumoNumero, { color: '#A66B16' }]}>
                  {produtosEstoqueBaixo}
                </Text>
                <Text style={styles.resumoLegenda}>Estoque baixo</Text>
              </View>

              <View style={styles.linhaResumo} />

              <View style={styles.resumoItem}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={22}
                  color="#B83232"
                />
                <Text style={[styles.resumoNumero, { color: '#B83232' }]}>
                  {produtosSemEstoque}
                </Text>
                <Text style={styles.resumoLegenda}>Sem estoque</Text>
              </View>
            </View>

            <Pressable style={styles.botaoAdicionar} onPress={abrirCadastro}>
              <MaterialCommunityIcons
                name="plus-circle-outline"
                size={21}
                color={BRANCO}
              />
              <Text style={styles.textoBotaoAdicionar}>
                Adicionar novo produto
              </Text>
            </Pressable>

            <View style={styles.linhaTituloLista}>
              <View style={{ flex: 1 }}>
                <Text style={styles.tituloCartao}>Produtos cadastrados</Text>
                <Text style={styles.textoPequeno}>
                  {produtos.length} produto(s) cadastrado(s)
                </Text>
              </View>

              <Pressable onPress={carregarDados}>
                <MaterialCommunityIcons
                  name="refresh"
                  size={23}
                  color={VERDE}
                />
              </Pressable>
            </View>

            <View style={styles.buscaContainer}>
              <MaterialCommunityIcons
                name="magnify"
                size={20}
                color={CINZA}
              />
              <TextInput
                style={styles.inputBusca}
                value={busca}
                onChangeText={setBusca}
                placeholder="Buscar produto..."
                placeholderTextColor="#89958C"
              />
              {busca.length > 0 && (
                <Pressable onPress={() => setBusca('')}>
                  <MaterialCommunityIcons
                    name="close-circle"
                    size={19}
                    color={CINZA}
                  />
                </Pressable>
              )}
            </View>

            {produtosFiltrados.length === 0 ? (
              <View style={styles.vazio}>
                <MaterialCommunityIcons
                  name="package-variant"
                  size={42}
                  color="#AAB8AC"
                />
                <Text style={styles.vazioTitulo}>
                  Nenhum produto encontrado
                </Text>
                <Text style={styles.textoPequeno}>
                  Cadastre um produto ou altere sua busca.
                </Text>
              </View>
            ) : (
              produtosFiltrados.map(produto => {
                const situacao = situacaoEstoque(
                  produto.Quantidade_estoque
                );

                return (
                  <Cartao key={produto.id_produto}>
                    <View style={styles.linhaProduto}>
                      {produto.imagem_uri ? (
                        <Image
                          source={{ uri: produto.imagem_uri }}
                          style={styles.imagemProduto}
                        />
                      ) : (
                        <View style={styles.imagemProdutoVazia}>
                          <MaterialCommunityIcons
                            name="food-outline"
                            size={30}
                            color={VERDE}
                          />
                        </View>
                      )}

                      <View style={{ flex: 1 }}>
                        <Text style={styles.nomeProduto}>
                          {produto.Nome}
                        </Text>
                        <Text style={styles.precoProduto}>
                          {formatarPreco(produto.Preco)}
                        </Text>
                        <Text style={styles.estoqueProduto}>
                          Estoque: {produto.Quantidade_estoque} unidade(s)
                        </Text>

                        <View
                          style={[
                            styles.etiquetaEstoque,
                            { backgroundColor: situacao.fundo },
                          ]}
                        >
                          <MaterialCommunityIcons
                            name={situacao.icone}
                            size={14}
                            color={situacao.texto}
                          />
                          <Text
                            style={[
                              styles.textoEtiquetaEstoque,
                              { color: situacao.texto },
                            ]}
                          >
                            {situacao.nome}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.acoesProduto}>
                      <Pressable
                        style={styles.botaoEditar}
                        onPress={() => editarProduto(produto)}
                      >
                        <MaterialCommunityIcons
                          name="pencil-outline"
                          size={17}
                          color={VERDE}
                        />
                        <Text style={styles.textoBotaoEditar}>Editar</Text>
                      </Pressable>

                      <Pressable
                        style={styles.botaoExcluir}
                        onPress={() => confirmarExclusao(produto)}
                      >
                        <MaterialCommunityIcons
                          name="delete-outline"
                          size={17}
                          color="#B83232"
                        />
                        <Text style={styles.textoBotaoExcluir}>Excluir</Text>
                      </Pressable>
                    </View>
                  </Cartao>
                );
              })
            )}
          </>
        )}

        {/* FORMULÁRIO DE PRODUTO */}
        {aba === 'estoque' && telaEstoque === 'formulario' && (
          <>
            <Pressable
              style={styles.botaoVoltar}
              onPress={cancelarCadastro}
            >
              <MaterialCommunityIcons
                name="arrow-left"
                size={20}
                color={VERDE}
              />
              <Text style={styles.textoBotaoVoltar}>
                Voltar para o estoque
              </Text>
            </Pressable>

            <View style={styles.cabecalhoSecao}>
              <Text style={styles.tituloSecao}>
                {idEdicao ? 'Editar produto' : 'Adicionar item'}
              </Text>
              <Text style={styles.descricaoSecao}>
                {idEdicao
                  ? 'Atualize as informações do produto.'
                  : 'Preencha os dados para cadastrar um produto na Cantina.'}
              </Text>
            </View>

            <Cartao>
              <Text style={styles.tituloCartao}>Informações do produto</Text>

              <Text style={styles.label}>Nome do produto</Text>
              <TextInput
                style={styles.input}
                value={nome}
                onChangeText={setNome}
                placeholder="Ex.: Pão de queijo"
                placeholderTextColor="#89958C"
              />

              <View style={styles.linhaCampos}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Preço (R$)</Text>
                  <TextInput
                    style={styles.input}
                    value={formatarEntradaMoeda(preco)}
                    onChangeText={texto => {
                      const apenasNumeros = texto
                        .replace(/\D/g, '')
                        .slice(0, 12);
                      setPreco(apenasNumeros);
                    }}
                    placeholder="0,00"
                    placeholderTextColor="#89958C"
                    keyboardType="number-pad"
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Quantidade em estoque</Text>
                  <TextInput
                    style={styles.input}
                    value={estoque}
                    onChangeText={setEstoque}
                    placeholder="0"
                    placeholderTextColor="#89958C"
                    keyboardType="number-pad"
                  />
                </View>
              </View>

              <Text style={styles.label}>Imagem do produto</Text>

              <Pressable
                style={styles.seletorImagem}
                onPress={selecionarImagem}
              >
                {imagemUri ? (
                  <Image
                    source={{ uri: imagemUri }}
                    style={styles.imagemPrevia}
                  />
                ) : (
                  <View style={styles.semImagem}>
                    <MaterialCommunityIcons
                      name="image-plus"
                      size={35}
                      color={VERDE}
                    />
                    <Text style={styles.textoSelecionarImagem}>
                      Selecionar imagem da galeria
                    </Text>
                    <Text style={styles.textoAjudaImagem}>
                      Escolha uma foto salva no dispositivo.
                    </Text>
                  </View>
                )}
              </Pressable>

              {imagemUri ? (
                <View style={styles.acoesImagem}>
                  <Pressable
                    onPress={selecionarImagem}
                    style={styles.botaoTrocarImagem}
                  >
                    <Text style={styles.textoBotaoSecundario}>
                      Trocar imagem
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setImagemUri('')}
                    style={styles.botaoRemoverImagem}
                  >
                    <Text style={styles.textoRemoverImagem}>Remover</Text>
                  </Pressable>
                </View>
              ) : null}

              <Pressable
                style={[
                  styles.botaoPrincipal,
                  salvando && styles.botaoDesabilitado,
                ]}
                onPress={salvarProduto}
                disabled={salvando}
              >
                {salvando ? (
                  <ActivityIndicator color={BRANCO} />
                ) : (
                  <Text style={styles.textoBotaoPrincipal}>
                    {idEdicao ? 'Salvar alterações' : 'Cadastrar produto'}
                  </Text>
                )}
              </Pressable>

              <Pressable
                style={styles.botaoCancelar}
                onPress={cancelarCadastro}
                disabled={salvando}
              >
                <Text style={styles.textoCancelar}>Cancelar</Text>
              </Pressable>
            </Cartao>
          </>
        )}

        {/* PEDIDOS */}
        {aba === 'pedidos' && (
          <>
            <View style={styles.cabecalhoSecao}>
              <Text style={styles.tituloSecao}>Pedidos da Cantina</Text>
              <Text style={styles.descricaoSecao}>
                Acompanhe os pedidos e atualize o preparo.
              </Text>
            </View>

            <View style={styles.filtros}>
              {FILTROS_PEDIDOS.map(filtro => {
                const selecionado = filtroPedido === filtro.id;

                return (
                  <Pressable
                    key={filtro.id}
                    onPress={() => setFiltroPedido(filtro.id)}
                    style={[
                      styles.filtro,
                      selecionado && styles.filtroSelecionado,
                    ]}
                  >
                    <Text
                      style={[
                        styles.textoFiltro,
                        selecionado && styles.textoFiltroSelecionado,
                      ]}
                    >
                      {filtro.nome}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {pedidosFiltrados.length === 0 ? (
              <View style={styles.vazio}>
                <MaterialCommunityIcons
                  name="clipboard-text-outline"
                  size={43}
                  color="#AAB8AC"
                />
                <Text style={styles.vazioTitulo}>
                  Nenhum pedido nesta categoria
                </Text>
                <Text style={styles.textoPequeno}>
                  Os novos pedidos dos alunos aparecerão aqui.
                </Text>
              </View>
            ) : (
              pedidosFiltrados.map(pedido => (
                <CartaoPedido
                  key={pedido.id_pedido}
                  pedido={pedido}
                  expandido={pedidoExpandido === pedido.id_pedido}
                  itens={itensPedido[pedido.id_pedido] || []}
                  carregandoItens={carregandoItens}
                  onDetalhes={() =>
                    carregarItensDoPedido(pedido.id_pedido)
                  }
                  onPreparar={() =>
                    confirmarAcaoPedido(pedido, 'PREPARANDO')
                  }
                  onPronto={() =>
                    confirmarAcaoPedido(pedido, 'PRONTO')
                  }
                />
              ))
            )}
          </>
        )}

        {/* HISTÓRICO */}
        {aba === 'historico' && (
          <>
            <View style={styles.cabecalhoSecao}>
              <Text style={styles.tituloSecao}>Histórico de pedidos</Text>
              <Text style={styles.descricaoSecao}>
                Consulte os pedidos prontos e cancelados.
              </Text>
            </View>

            {pedidosHistorico.length === 0 ? (
              <View style={styles.vazio}>
                <MaterialCommunityIcons
                  name="history"
                  size={43}
                  color="#AAB8AC"
                />
                <Text style={styles.vazioTitulo}>Histórico vazio</Text>
                <Text style={styles.textoPequeno}>
                  Os pedidos concluídos ou cancelados aparecerão aqui.
                </Text>
              </View>
            ) : (
              <View style={styles.tabela}>
                <View style={styles.tabelaCabecalho}>
                  <Text style={[styles.tabelaTitulo, styles.colunaData]}>
                    Data
                  </Text>
                  <Text style={[styles.tabelaTitulo, styles.colunaNome]}>
                    Nome
                  </Text>
                  <Text style={[styles.tabelaTitulo, styles.colunaValor]}>
                    Valor
                  </Text>
                  <Text style={[styles.tabelaTitulo, styles.colunaEstado]}>
                    Estado
                  </Text>
                </View>

                {pedidosHistorico.map(pedido => {
                  const cores = corStatus(pedido.status);

                  return (
                    <Pressable
                      key={pedido.id_pedido}
                      style={styles.tabelaLinha}
                      onPress={() =>
                        carregarItensDoPedido(pedido.id_pedido)
                      }
                    >
                      <View style={styles.colunaData}>
                        <Text style={styles.tabelaTexto}>
                          {formatarDataCurta(pedido.data_hora_pedido)}
                        </Text>
                        <Text style={styles.tabelaSubtexto}>
                          #{pedido.id_pedido}
                        </Text>
                      </View>

                      <View style={styles.colunaNome}>
                        <Text style={styles.tabelaNome} numberOfLines={2}>
                          {pedido.nome_aluno || 'Aluno'}
                        </Text>
                        <Text style={styles.tabelaSubtexto} numberOfLines={1}>
                          {pedido.turma_aluno || 'Sem turma'}
                        </Text>
                      </View>

                      <Text style={[styles.tabelaValor, styles.colunaValor]}>
                        {formatarPreco(pedido.valor_total)}
                      </Text>

                      <View style={styles.colunaEstado}>
                        <View
                          style={[
                            styles.tabelaStatus,
                            { backgroundColor: cores.fundo },
                          ]}
                        >
                          <Text
                            style={[
                              styles.tabelaStatusTexto,
                              { color: cores.texto },
                            ]}
                          >
                            {nomeStatus(pedido.status)}
                          </Text>
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <Text style={styles.ajudaHistorico}>
              Toque em um pedido para consultar seus itens.
            </Text>

            {pedidoExpandido !== null &&
              pedidosHistorico.some(
                pedido => pedido.id_pedido === pedidoExpandido
              ) && (
                <Cartao>
                  <View style={styles.linhaTituloLista}>
                    <Text style={styles.tituloCartao}>
                      Itens do pedido #{pedidoExpandido}
                    </Text>
                    <Pressable onPress={() => setPedidoExpandido(null)}>
                      <MaterialCommunityIcons
                        name="close"
                        size={21}
                        color={CINZA}
                      />
                    </Pressable>
                  </View>

                  {carregandoItens ? (
                    <ActivityIndicator color={VERDE} />
                  ) : (itensPedido[pedidoExpandido] || []).length === 0 ? (
                    <Text style={styles.textoPequeno}>
                      Nenhum item encontrado.
                    </Text>
                  ) : (
                    (itensPedido[pedidoExpandido] || []).map(item => (
                      <View key={item.id_item} style={styles.itemPedido}>
                        <Text style={styles.itemPedidoNome}>
                          {item.quantidade}x {item.Nome}
                        </Text>
                        <Text style={styles.itemPedidoPreco}>
                          {formatarPreco(
                            Number(item.Preco) * item.quantidade
                          )}
                        </Text>
                      </View>
                    ))
                  )}
                </Cartao>
              )}
          </>
        )}

        <Pressable
          style={styles.botaoAtualizar}
          onPress={carregarDados}
        >
          <MaterialCommunityIcons
            name="refresh"
            size={18}
            color={VERDE}
          />
          <Text style={styles.textoBotaoAtualizar}>
            Atualizar informações
          </Text>
        </Pressable>
      </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: FUNDO,
  },
  telaCentralizada: {
    flex: 1,
    backgroundColor: FUNDO,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },
  topo: {
    backgroundColor: VERDE_ESCURO,
    paddingTop: 52,
    paddingHorizontal: 22,
    paddingBottom: 25,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  marca: {
    color: '#BCE3C7',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1.2,
  },
  tituloTopo: {
    color: BRANCO,
    fontSize: 25,
    fontWeight: 'bold',
    marginTop: 5,
  },
  subtituloTopo: {
    color: '#D8EBDD',
    fontSize: 13,
    marginTop: 5,
  },
  botaoSair: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: BRANCO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navegacao: {
    flexDirection: 'row',
    backgroundColor: BRANCO,
    marginHorizontal: 15,
    marginTop: 14,
    borderRadius: 16,
    padding: 6,
    elevation: 2,
  },
  botaoAba: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
  },
  botaoAbaSelecionado: {
    backgroundColor: VERDE_CLARO,
  },
  textoAba: {
    color: '#89938B',
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },
  textoAbaSelecionado: {
    color: VERDE,
    fontWeight: 'bold',
  },
  conteudo: {
    padding: 17,
    paddingBottom: 45,
  },
  cabecalhoSecao: {
    marginBottom: 16,
  },
  tituloSecao: {
    color: VERDE_ESCURO,
    fontSize: 22,
    fontWeight: 'bold',
  },
  descricaoSecao: {
    color: CINZA,
    fontSize: 13,
    marginTop: 5,
    lineHeight: 19,
  },
  cartao: {
    backgroundColor: BRANCO,
    borderRadius: 17,
    padding: 16,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: '#E5ECE5',
    elevation: 2,
    shadowColor: VERDE_ESCURO,
    shadowOpacity: 0.04,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 2 },
  },
  resumo: {
    backgroundColor: BRANCO,
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 7,
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: '#E5ECE5',
  },
  resumoItem: {
    flex: 1,
    alignItems: 'center',
  },
  resumoNumero: {
    color: VERDE_ESCURO,
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 4,
  },
  resumoLegenda: {
    color: CINZA,
    fontSize: 10,
    marginTop: 3,
    textAlign: 'center',
  },
  linhaResumo: {
    width: 1,
    height: 48,
    backgroundColor: '#E5ECE5',
  },
  botaoAdicionar: {
    backgroundColor: VERDE,
    borderRadius: 13,
    paddingVertical: 15,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginBottom: 21,
    elevation: 2,
  },
  textoBotaoAdicionar: {
    color: BRANCO,
    fontSize: 14,
    fontWeight: 'bold',
  },
  botaoVoltar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 8,
    marginBottom: 13,
  },
  textoBotaoVoltar: {
    color: VERDE,
    fontWeight: 'bold',
    fontSize: 13,
  },
  tituloCartao: {
    color: VERDE_ESCURO,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  label: {
    color: '#34483B',
    fontWeight: '600',
    fontSize: 13,
    marginTop: 14,
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#F7F9F7',
    borderWidth: 1,
    borderColor: '#E0E9E1',
    borderRadius: 11,
    padding: 12,
    color: '#263B2D',
    fontSize: 14,
  },
  linhaCampos: {
    flexDirection: 'row',
    gap: 10,
  },
  seletorImagem: {
    minHeight: 135,
    borderWidth: 1,
    borderColor: '#BBD4C0',
    borderStyle: 'dashed',
    borderRadius: 13,
    overflow: 'hidden',
    backgroundColor: '#F7FAF7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  semImagem: {
    alignItems: 'center',
    padding: 18,
  },
  textoSelecionarImagem: {
    color: VERDE,
    fontWeight: 'bold',
    fontSize: 13,
    marginTop: 7,
  },
  textoAjudaImagem: {
    color: CINZA,
    fontSize: 11,
    marginTop: 4,
  },
  imagemPrevia: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
  },
  acoesImagem: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  botaoTrocarImagem: {
    padding: 8,
  },
  textoBotaoSecundario: {
    color: VERDE,
    fontWeight: 'bold',
    fontSize: 12,
  },
  botaoRemoverImagem: {
    padding: 8,
  },
  textoRemoverImagem: {
    color: '#B83232',
    fontWeight: 'bold',
    fontSize: 12,
  },
  botaoPrincipal: {
    backgroundColor: VERDE,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  textoBotaoPrincipal: {
    color: BRANCO,
    fontSize: 14,
    fontWeight: 'bold',
  },
  botaoDesabilitado: {
    opacity: 0.6,
  },
  botaoCancelar: {
    padding: 12,
    alignItems: 'center',
  },
  textoCancelar: {
    color: CINZA,
    fontWeight: '600',
  },
  linhaTituloLista: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 10,
  },
  textoPequeno: {
    color: CINZA,
    fontSize: 11,
    marginTop: 4,
  },
  buscaContainer: {
    backgroundColor: BRANCO,
    borderWidth: 1,
    borderColor: '#E0E9E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 13,
  },
  inputBusca: {
    flex: 1,
    padding: 12,
    color: VERDE_ESCURO,
    fontSize: 13,
  },
  vazio: {
    backgroundColor: BRANCO,
    borderRadius: 16,
    padding: 25,
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5ECE5',
  },
  vazioTitulo: {
    color: VERDE_ESCURO,
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 9,
    marginBottom: 3,
  },
  linhaProduto: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  imagemProduto: {
    width: 76,
    height: 76,
    borderRadius: 13,
    marginRight: 13,
    backgroundColor: '#EEF3EF',
  },
  imagemProdutoVazia: {
    width: 76,
    height: 76,
    borderRadius: 13,
    marginRight: 13,
    backgroundColor: VERDE_CLARO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nomeProduto: {
    color: VERDE_ESCURO,
    fontSize: 16,
    fontWeight: 'bold',
  },
  precoProduto: {
    color: VERDE,
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 4,
  },
  estoqueProduto: {
    color: CINZA,
    fontSize: 11,
    marginTop: 4,
  },
  etiquetaEstoque: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 7,
  },
  textoEtiquetaEstoque: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  acoesProduto: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#EDF1ED',
    marginTop: 13,
    paddingTop: 10,
    gap: 17,
  },
  botaoEditar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
  },
  textoBotaoEditar: {
    color: VERDE,
    fontWeight: 'bold',
    fontSize: 12,
  },
  botaoExcluir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
  },
  textoBotaoExcluir: {
    color: '#B83232',
    fontWeight: 'bold',
    fontSize: 12,
  },
  filtros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 15,
  },
  filtro: {
    backgroundColor: BRANCO,
    borderWidth: 1,
    borderColor: '#E1E9E2',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  filtroSelecionado: {
    backgroundColor: VERDE,
    borderColor: VERDE,
  },
  textoFiltro: {
    color: CINZA,
    fontSize: 11,
    fontWeight: '600',
  },
  textoFiltroSelecionado: {
    color: BRANCO,
    fontWeight: 'bold',
  },
  linhaPedido: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  codigoPedido: {
    color: VERDE,
    fontSize: 12,
    fontWeight: 'bold',
  },
  nomeAluno: {
    color: VERDE_ESCURO,
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 5,
  },
  turmaAluno: {
    color: CINZA,
    fontSize: 11,
    marginTop: 3,
  },
  etiquetaStatus: {
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  divisor: {
    height: 1,
    backgroundColor: '#E9EFEA',
    marginVertical: 12,
  },
  linhaInformacao: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  valorInformacao: {
    color: VERDE_ESCURO,
    fontSize: 11,
    fontWeight: '600',
  },
  valorTotal: {
    color: VERDE,
    fontSize: 14,
    fontWeight: 'bold',
  },
  botaoDetalhes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: VERDE_CLARO,
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
  },
  textoBotaoDetalhes: {
    color: VERDE,
    fontSize: 12,
    fontWeight: 'bold',
    flex: 1,
    marginLeft: 7,
  },
  areaItens: {
    backgroundColor: '#F7FAF7',
    borderRadius: 10,
    padding: 11,
    marginTop: 9,
  },
  itemPedido: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#E5ECE5',
  },
  itemPedidoNome: {
    color: VERDE_ESCURO,
    fontSize: 12,
    flex: 1,
  },
  itemPedidoPreco: {
    color: VERDE,
    fontSize: 12,
    fontWeight: 'bold',
  },
  botaoPreparar: {
    backgroundColor: '#B87928',
    borderRadius: 11,
    padding: 12,
    marginTop: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  botaoPronto: {
    backgroundColor: VERDE,
    borderRadius: 11,
    padding: 12,
    marginTop: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  textoBotaoAcao: {
    color: BRANCO,
    fontWeight: 'bold',
    fontSize: 12,
  },
  avisoPronto: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: VERDE_CLARO,
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
    gap: 7,
  },
  textoAvisoPronto: {
    color: VERDE_ESCURO,
    fontSize: 11,
    flex: 1,
  },
  tabela: {
    backgroundColor: BRANCO,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5ECE5',
    overflow: 'hidden',
  },
  tabelaCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: VERDE_ESCURO,
    paddingVertical: 13,
    paddingHorizontal: 9,
  },
  tabelaTitulo: {
    color: BRANCO,
    fontSize: 10,
    fontWeight: 'bold',
  },
  tabelaLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#E9EFEA',
    minHeight: 65,
  },
  colunaData: {
    width: '22%',
    paddingRight: 3,
  },
  colunaNome: {
    width: '29%',
    paddingRight: 3,
  },
  colunaValor: {
    width: '23%',
    paddingRight: 2,
  },
  colunaEstado: {
    width: '26%',
    alignItems: 'flex-start',
  },
  tabelaTexto: {
    color: VERDE_ESCURO,
    fontSize: 10,
    fontWeight: '600',
  },
  tabelaSubtexto: {
    color: CINZA,
    fontSize: 9,
    marginTop: 3,
  },
  tabelaNome: {
    color: VERDE_ESCURO,
    fontSize: 10,
    fontWeight: 'bold',
  },
  tabelaValor: {
    color: VERDE,
    fontSize: 10,
    fontWeight: 'bold',
  },
  tabelaStatus: {
    borderRadius: 7,
    paddingHorizontal: 5,
    paddingVertical: 5,
  },
  tabelaStatusTexto: {
    fontSize: 9,
    fontWeight: 'bold',
  },
  ajudaHistorico: {
    color: CINZA,
    fontSize: 11,
    marginTop: 10,
    marginBottom: 13,
  },
  botaoAtualizar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    padding: 13,
    marginTop: 5,
  },
  textoBotaoAtualizar: {
    color: VERDE,
    fontSize: 12,
    fontWeight: 'bold',
  },
  avisoAtualizacao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginBottom: 12,
  },
  tituloErro: {
    color: VERDE_ESCURO,
    fontSize: 19,
    fontWeight: 'bold',
    marginTop: 13,
    textAlign: 'center',
  },
  textoErro: {
    color: CINZA,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  textoCarregando: {
    color: VERDE,
    fontWeight: '600',
    marginTop: 12,
  },
});
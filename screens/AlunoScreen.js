import { useCallback, useEffect, useMemo, useState, memo } from 'react';
import {
  Alert,
  ActivityIndicator,
  ScrollView,
  FlatList,
  Image,
  Text,
  TextInput,
  Pressable,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getDatabase } from '../database/database';

const VERDE = '#287A4B';
const VERDE_ESCURO = '#174B36';
const VERDE_CLARO = '#EAF5ED';
const FUNDO = '#F3F8F4';
const CINZA = '#68756C';

function obterDataHoraLocal() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  const hora = String(agora.getHours()).padStart(2, '0');
  const minuto = String(agora.getMinutes()).padStart(2, '0');
  const segundo = String(agora.getSeconds()).padStart(2, '0');

  return `${ano}-${mes}-${dia} ${hora}:${minuto}:${segundo}`;
}

function formatarDataCardapio(data) {
  if (!data) return '';

  const [ano, mes, dia] = data.split('-').map(Number);

  return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR', {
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

function formatarPrecoProduto(valor) {
  return `R$ ${Number(valor || 0).toFixed(2).replace('.', ',')}`;
}

// O componente memoizado evita redesenhar os produtos que não mudaram
// quando o aluno troca a ordenação.
const ProdutoCantinaItem = memo(function ProdutoCantinaItem({ produto, onAdicionar }) {
  return (
    <View
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 18,
        padding: 17,
        marginBottom: 14,
        borderWidth: 1,
        borderColor: '#E6EEE7',
        elevation: 2,
        shadowColor: '#174B36',
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {produto.imagem_uri ? (
          <Image
            source={{ uri: produto.imagem_uri }}
            style={{ width: 76, height: 76, borderRadius: 14, backgroundColor: '#EAF5ED' }}
            resizeMode="cover"
          />
        ) : (
          <View style={{ width: 76, height: 76, borderRadius: 14, backgroundColor: '#EAF5ED', alignItems: 'center', justifyContent: 'center' }}>
            <MaterialCommunityIcons name="food" size={30} color="#287A4B" />
          </View>
        )}

        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#174B36' }}>
            {produto.Nome}
          </Text>
          <Text style={{ fontSize: 15, color: '#287A4B', fontWeight: 'bold', marginTop: 4 }}>
            {formatarPrecoProduto(produto.Preco)}
          </Text>
          <Text style={{ color: '#68756C', fontSize: 11, marginTop: 3 }}>
            Estoque: {produto.Quantidade_estoque}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={() => onAdicionar(produto)}
        style={{ backgroundColor: '#287A4B', borderRadius: 11, padding: 12, alignItems: 'center', marginTop: 14, flexDirection: 'row', justifyContent: 'center' }}
      >
        <MaterialCommunityIcons name="plus" size={19} color="#FFFFFF" />
        <Text style={{ color: '#FFFFFF', fontWeight: 'bold', marginLeft: 6 }}>
          Adicionar ao carrinho
        </Text>
      </Pressable>
    </View>
  );
});

export default function AlunoScreen({ usuario, onSair }) {
  const [aba, setAba] = useState('inicio');
  const [produtos, setProdutos] = useState([]);
  const [cardapiosSemana, setCardapiosSemana] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [carrinho, setCarrinho] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);

  // Controla quais pedidos estão com os detalhes abertos.
  const [pedidosExpandidos, setPedidosExpandidos] = useState([]);

  // Pesquisa e ordenação da cantina.
  const [pesquisaProduto, setPesquisaProduto] = useState('');
  const [ordemProdutos, setOrdemProdutos] = useState('padrao');

  const idAluno = usuario?.id_aluno;

  const dataHoje = obterDataHoraLocal().slice(0, 10);

  const cardapioHoje = cardapiosSemana.find(
    item => item.data_cardapio === dataHoje
  ) || null;

  const confirmadoHoje = !!cardapioHoje?.confirmado;

  const pedidoMaisRecente = pedidos.length > 0 ? pedidos[0] : null;

  async function carregarDados() {
    if (!idAluno) {
      setCarregando(false);
      return;
    }

    try {
      setAtualizando(true);

      const db = await getDatabase();

      const listaProdutos = await db.getAllAsync(
        `SELECT * FROM ProdutoCantina
         WHERE Quantidade_estoque > 0
         ORDER BY Nome`
      );

      const hoje = new Date();

      const dataAtual =
        `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;

      // Exibe os cardápios cadastrados do dia atual até sexta-feira.
      const diaSemana = hoje.getDay();
      const diasAteSexta = diaSemana <= 5 ? 5 - diaSemana : 0;

      const sexta = new Date(
        hoje.getFullYear(),
        hoje.getMonth(),
        hoje.getDate() + diasAteSexta
      );

      const dataSexta =
        `${sexta.getFullYear()}-${String(sexta.getMonth() + 1).padStart(2, '0')}-${String(sexta.getDate()).padStart(2, '0')}`;

      const menus = await db.getAllAsync(
        `SELECT
           C.*,
           CASE WHEN CM.id_confirmacao IS NULL THEN 0 ELSE 1 END AS confirmado
         FROM CardapioMerenda C
         LEFT JOIN ConfirmacaoMerenda CM
           ON CM.id_cardapio = C.id_cardapio
          AND CM.id_aluno = ?
         WHERE C.data_cardapio BETWEEN ? AND ?
           AND C.arquivado = 0
         ORDER BY C.data_cardapio ASC`,
        [idAluno, dataAtual, dataSexta]
      );

      // Busca os pedidos e seus respectivos produtos.
      // O LEFT JOIN mantém o pedido mesmo se não houver itens associados.
      const resultadoPedidos = await db.getAllAsync(
        `SELECT
           P.*,
           IP.rowid AS id_item,
           IP.id_produto,
           IP.quantidade,
           PC.Nome AS nome_produto,
           PC.Preco AS preco_unitario
         FROM Pedido P
         LEFT JOIN ItemPedido IP
           ON IP.id_pedido = P.id_pedido
         LEFT JOIN ProdutoCantina PC
           ON PC.id_produto = IP.id_produto
         WHERE P.id_aluno = ?
         ORDER BY P.id_pedido DESC, IP.rowid ASC`,
        [idAluno]
      );

      // Agrupa os itens dentro de cada pedido.
      const pedidosAgrupados = {};

      resultadoPedidos.forEach(linha => {
        const idPedido = linha.id_pedido;

        if (!pedidosAgrupados[idPedido]) {
          pedidosAgrupados[idPedido] = {
            id_pedido: linha.id_pedido,
            id_aluno: linha.id_aluno,
            data_hora_pedido: linha.data_hora_pedido,
            status: linha.status,
            itens: [],
            total: 0,
            quantidade_itens: 0,
          };
        }

        if (linha.id_produto !== null && linha.id_produto !== undefined) {
          const preco = Number(linha.preco_unitario || 0);
          const quantidade = Number(linha.quantidade || 0);
          const subtotal = preco * quantidade;

          pedidosAgrupados[idPedido].itens.push({
            id_item: linha.id_item,
            id_produto: linha.id_produto,
            nome_produto: linha.nome_produto || 'Produto indisponível',
            quantidade,
            preco_unitario: preco,
            subtotal,
          });

          pedidosAgrupados[idPedido].total += subtotal;
          pedidosAgrupados[idPedido].quantidade_itens += quantidade;
        }
      });

      const listaPedidos = Object.values(pedidosAgrupados);

      setProdutos(listaProdutos);
      setCardapiosSemana(menus);
      setPedidos(listaPedidos);
    } catch (erro) {
      Alert.alert('Erro', 'Não foi possível carregar os dados.');
      console.log('Erro ao carregar dados:', erro);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, [idAluno, aba]);

  // Enquanto o aluno estiver na aba Merenda, procura atualizações automaticamente.
  useEffect(() => {
    if (aba !== 'merenda' || !idAluno) return;

    const intervalo = setInterval(() => {
      carregarDados();
    }, 10000);

    return () => clearInterval(intervalo);
  }, [aba, idAluno]);

  const adicionarCarrinho = useCallback((produto) => {
    setCarrinho(atual => {
      const existente = atual.find(
        item => item.id_produto === produto.id_produto
      );

      const quantidadeAtual = existente?.quantidade || 0;

      if (quantidadeAtual >= produto.Quantidade_estoque) {
        Alert.alert(
          'Estoque insuficiente',
          'Não há mais unidades disponíveis.'
        );
        return atual;
      }

      if (existente) {
        return atual.map(item =>
          item.id_produto === produto.id_produto
            ? { ...item, quantidade: item.quantidade + 1 }
            : item
        );
      }

      return [...atual, { ...produto, quantidade: 1 }];
    });
  }, []);

  const renderProdutoCantina = useCallback(
    ({ item }) => (
      <ProdutoCantinaItem
        produto={item}
        onAdicionar={adicionarCarrinho}
      />
    ),
    [adicionarCarrinho]
  );

  function alterarQuantidade(idProduto, valor) {
    setCarrinho(atual =>
      atual
        .map(item =>
          item.id_produto === idProduto
            ? { ...item, quantidade: item.quantidade + valor }
            : item
        )
        .filter(item => item.quantidade > 0)
    );
  }

  const total = carrinho.reduce(
    (soma, item) => soma + Number(item.Preco) * item.quantidade,
    0
  );

  const quantidadeItens = carrinho.reduce(
    (soma, item) => soma + item.quantidade,
    0
  );

  // Filtra e ordena somente quando os produtos, a busca ou a opção
  // de ordenação mudarem. Isso evita refazer o processamento em cada render.
  const produtosExibidos = useMemo(() => {
    const termo = pesquisaProduto.trim().toLowerCase();
    const resultado = produtos.filter(produto =>
      String(produto.Nome || '').toLowerCase().includes(termo)
    );

    if (ordemProdutos === 'menor') {
      resultado.sort((a, b) => Number(a.Preco || 0) - Number(b.Preco || 0));
    } else if (ordemProdutos === 'maior') {
      resultado.sort((a, b) => Number(b.Preco || 0) - Number(a.Preco || 0));
    } else if (ordemProdutos === 'nome') {
      // Comparação simples de texto evita custo repetido de localeCompare.
      resultado.sort((a, b) => {
        const nomeA = String(a.Nome || '').toLowerCase();
        const nomeB = String(b.Nome || '').toLowerCase();
        if (nomeA < nomeB) return -1;
        if (nomeA > nomeB) return 1;
        return 0;
      });
    }

    return resultado;
  }, [produtos, pesquisaProduto, ordemProdutos]);

  function alternarDetalhesPedido(idPedido) {
    setPedidosExpandidos(atual =>
      atual.includes(idPedido)
        ? atual.filter(id => id !== idPedido)
        : [...atual, idPedido]
    );
  }

  async function finalizarPedido() {
    if (carrinho.length === 0) {
      Alert.alert(
        'Carrinho vazio',
        'Adicione produtos antes de continuar.'
      );
      return;
    }

    if (!idAluno) {
      Alert.alert('Erro', 'Não foi possível identificar sua conta.');
      return;
    }

    try {
      const db = await getDatabase();

      await db.withTransactionAsync(async () => {
        for (const item of carrinho) {
          const produtoAtual = await db.getFirstAsync(
            `SELECT Quantidade_estoque FROM ProdutoCantina
             WHERE id_produto = ?`,
            [item.id_produto]
          );

          if (
            !produtoAtual ||
            produtoAtual.Quantidade_estoque < item.quantidade
          ) {
            throw new Error(`Estoque insuficiente para ${item.Nome}.`);
          }
        }

        const dataHora = obterDataHoraLocal();

        const resultado = await db.runAsync(
          `INSERT INTO Pedido (id_aluno, data_hora_pedido, status)
           VALUES (?, ?, 'PENDENTE')`,
          [idAluno, dataHora]
        );

        const idPedido = resultado.lastInsertRowId;

        for (const item of carrinho) {
          await db.runAsync(
            `INSERT INTO ItemPedido
             (id_pedido, id_produto, quantidade)
             VALUES (?, ?, ?)`,
            [idPedido, item.id_produto, item.quantidade]
          );

          await db.runAsync(
            `UPDATE ProdutoCantina
             SET Quantidade_estoque = Quantidade_estoque - ?
             WHERE id_produto = ?`,
            [item.quantidade, item.id_produto]
          );
        }
      });

      setCarrinho([]);

      Alert.alert('Pedido realizado!', 'Seu pedido foi registrado.');

      setAba('pedidos');

      await carregarDados();
    } catch (erro) {
      Alert.alert(
        'Não foi possível realizar o pedido',
        erro.message
      );
    }
  }

  async function cancelarPedido(idPedido) {
    Alert.alert(
      'Cancelar pedido',
      'Deseja realmente cancelar este pedido?',
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Cancelar pedido',
          style: 'destructive',
          onPress: async () => {
            try {
              const db = await getDatabase();

              await db.withTransactionAsync(async () => {
                const pedido = await db.getFirstAsync(
                  `SELECT status FROM Pedido
                   WHERE id_pedido = ? AND id_aluno = ?`,
                  [idPedido, idAluno]
                );

                if (!pedido || pedido.status !== 'PENDENTE') {
                  throw new Error(
                    'Somente pedidos pendentes podem ser cancelados.'
                  );
                }

                const itens = await db.getAllAsync(
                  `SELECT id_produto, quantidade FROM ItemPedido
                   WHERE id_pedido = ?`,
                  [idPedido]
                );

                for (const item of itens) {
                  await db.runAsync(
                    `UPDATE ProdutoCantina
                     SET Quantidade_estoque = Quantidade_estoque + ?
                     WHERE id_produto = ?`,
                    [item.quantidade, item.id_produto]
                  );
                }

                await db.runAsync(
                  `UPDATE Pedido SET status = 'CANCELADO'
                   WHERE id_pedido = ? AND status = 'PENDENTE'`,
                  [idPedido]
                );
              });

              Alert.alert('Pedido cancelado', 'O pedido foi cancelado.');

              await carregarDados();
            } catch (erro) {
              Alert.alert('Erro', erro.message);
            }
          },
        },
      ]
    );
  }

  async function confirmarMerenda(cardapioSelecionado) {
    if (!cardapioSelecionado) return;

    if (!idAluno) {
      Alert.alert('Erro', 'Não foi possível identificar sua conta.');
      return;
    }

    if (cardapioSelecionado.confirmado) {
      Alert.alert('Merenda confirmada', 'Você já confirmou esta merenda.');
      return;
    }

    try {
      const agora = new Date();

      const [ano, mes, dia] = cardapioSelecionado.data_cardapio
        .split('-')
        .map(Number);

      const [hora, minuto] =
        cardapioSelecionado.horario_limite_confirmacao.split(':');

      const limite = new Date(
        ano,
        mes - 1,
        dia,
        Number(hora),
        Number(minuto),
        0,
        0
      );

      if (agora > limite) {
        Alert.alert(
          'Prazo encerrado',
          'O horário para confirmar esta merenda terminou.'
        );
        return;
      }

      const db = await getDatabase();

      await db.runAsync(
        `INSERT INTO ConfirmacaoMerenda
         (id_aluno, id_cardapio, data_confirmacao)
         VALUES (?, ?, ?)`,
        [
          idAluno,
          cardapioSelecionado.id_cardapio,
          obterDataHoraLocal(),
        ]
      );

      setCardapiosSemana(atual =>
        atual.map(item =>
          item.id_cardapio === cardapioSelecionado.id_cardapio
            ? { ...item, confirmado: 1 }
            : item
        )
      );

      Alert.alert('Confirmado!', 'Sua merenda foi confirmada.');
    } catch (erro) {
      Alert.alert(
        'Atenção',
        'Você já confirmou ou não foi possível registrar.'
      );
    }
  }

  function formatarPreco(valor) {
    return `R$ ${Number(valor || 0).toFixed(2).replace('.', ',')}`;
  }

  function formatarDataPedido(valor) {
    if (!valor) return 'Não disponível';

    const dataNormalizada = String(valor).replace('T', ' ');
    const [data, hora] = dataNormalizada.split(' ');

    if (!data) return dataNormalizada;

    const [ano, mes, dia] = data.split('-').map(Number);

    if (!ano || !mes || !dia) return dataNormalizada;

    const dataFormatada = new Date(ano, mes - 1, dia).toLocaleDateString(
      'pt-BR'
    );

    return hora
      ? `${dataFormatada} às ${hora.slice(0, 5)}`
      : dataFormatada;
  }

  function Cartao({ children, estilo }) {
    return (
      <View
        style={[
          {
            backgroundColor: '#FFFFFF',
            borderRadius: 18,
            padding: 17,
            marginBottom: 14,
            borderWidth: 1,
            borderColor: '#E6EEE7',
            elevation: 2,
            shadowColor: '#174B36',
            shadowOpacity: 0.05,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 3 },
          },
          estilo,
        ]}
      >
        {children}
      </View>
    );
  }

  function Titulo({ children, subtitulo }) {
    return (
      <View style={{ marginBottom: 17 }}>
        <Text
          style={{
            fontSize: 23,
            fontWeight: 'bold',
            color: VERDE_ESCURO,
          }}
        >
          {children}
        </Text>

        {subtitulo ? (
          <Text
            style={{
              fontSize: 13,
              color: CINZA,
              marginTop: 4,
            }}
          >
            {subtitulo}
          </Text>
        ) : null}
      </View>
    );
  }

  function BotaoVoltar() {
    return (
      <Pressable
        onPress={() => setAba('inicio')}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: '#DCE9DE',
          paddingHorizontal: 13,
          paddingVertical: 9,
          borderRadius: 12,
          marginBottom: 17,
        }}
      >
        <MaterialCommunityIcons
          name="arrow-left"
          size={19}
          color={VERDE}
        />

        <Text
          style={{
            color: VERDE,
            fontWeight: 'bold',
            marginLeft: 6,
            fontSize: 13,
          }}
        >
          Voltar ao início
        </Text>
      </Pressable>
    );
  }

  function BotaoAba({ nome, texto, icone }) {
    const selecionado = aba === nome;

    return (
      <Pressable
        onPress={() => setAba(nome)}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingVertical: 9,
          borderRadius: 14,
          backgroundColor: selecionado ? VERDE_CLARO : '#FFFFFF',
        }}
      >
        <MaterialCommunityIcons
          name={icone}
          size={23}
          color={selecionado ? VERDE : '#89938B'}
        />

        <Text
          style={{
            fontSize: 10,
            fontWeight: selecionado ? 'bold' : '500',
            color: selecionado ? VERDE : '#89938B',
            marginTop: 4,
          }}
        >
          {texto}
        </Text>
      </Pressable>
    );
  }

  if (!idAluno) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: FUNDO,
          padding: 25,
        }}
      >
        <MaterialCommunityIcons
          name="account-alert-outline"
          size={55}
          color={VERDE}
        />

        <Text
          style={{
            color: VERDE_ESCURO,
            fontSize: 19,
            fontWeight: 'bold',
            marginTop: 15,
            textAlign: 'center',
          }}
        >
          Não foi possível identificar o aluno
        </Text>

        <Text
          style={{
            color: CINZA,
            textAlign: 'center',
            marginTop: 8,
            lineHeight: 21,
          }}
        >
          Saia da conta e entre novamente para carregar seus dados.
        </Text>

        <Pressable
          onPress={onSair}
          style={{
            backgroundColor: VERDE,
            paddingHorizontal: 25,
            paddingVertical: 13,
            borderRadius: 12,
            marginTop: 20,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>
            Voltar ao login
          </Text>
        </Pressable>
      </View>
    );
  }

  if (carregando) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: FUNDO,
        }}
      >
        <ActivityIndicator size="large" color={VERDE} />

        <Text style={{ marginTop: 12, color: VERDE, fontWeight: '600' }}>
          Carregando sua área...
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: FUNDO }}>
      {/* CABEÇALHO */}
      <View
        style={{
          backgroundColor: VERDE,
          paddingTop: 48,
          paddingHorizontal: 22,
          paddingBottom: 25,
          borderBottomLeftRadius: 27,
          borderBottomRightRadius: 27,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: '#DCEFE1',
                fontSize: 13,
                fontWeight: '600',
                letterSpacing: 1,
              }}
            >
              NUTRISCHOOL
            </Text>

            <Text
              style={{
                color: '#FFFFFF',
                fontSize: 25,
                fontWeight: 'bold',
                marginTop: 5,
              }}
            >
              Olá, {usuario?.Nome || 'Aluno'}!
            </Text>

            <Text
              style={{
                color: '#E4F2E7',
                fontSize: 13,
                marginTop: 5,
              }}
            >
              Turma: {usuario?.Turma || 'Não informada'}
            </Text>
          </View>

          <Pressable
            onPress={onSair}
            style={{
              width: 43,
              height: 43,
              borderRadius: 15,
              backgroundColor: 'rgba(255,255,255,0.16)',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <MaterialCommunityIcons
              name="logout"
              size={22}
              color="#FFFFFF"
            />
          </Pressable>
        </View>

        <View
          style={{
            backgroundColor: 'rgba(255,255,255,0.13)',
            borderRadius: 15,
            padding: 13,
            marginTop: 20,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <MaterialCommunityIcons
            name="leaf"
            size={25}
            color="#D9F0DF"
          />

          <Text
            style={{
              color: '#FFFFFF',
              fontSize: 12,
              marginLeft: 10,
              flex: 1,
            }}
          >
            Sua alimentação e seus pedidos em um só lugar.
          </Text>
        </View>
      </View>

      {/* MENU SUPERIOR */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 9,
          paddingVertical: 9,
          borderBottomWidth: 1,
          borderBottomColor: '#E3EBE4',
          elevation: 4,
        }}
      >
        <BotaoAba nome="inicio" texto="Início" icone="home-outline" />
        <BotaoAba nome="merenda" texto="Merenda" icone="food-apple-outline" />
        <BotaoAba nome="cantina" texto="Cantina" icone="store-outline" />
        <BotaoAba nome="pedidos" texto="Pedidos" icone="receipt-text-outline" />
      </View>

      {/* CONTEÚDO */}
      {aba === 'inicio' && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: 19,
            paddingBottom: 28,
          }}
        >
          {atualizando && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}
            >
              <ActivityIndicator size="small" color={VERDE} />

              <Text style={{ color: CINZA, fontSize: 11, marginLeft: 7 }}>
                Atualizando informações...
              </Text>
            </View>
          )}

          {/* INÍCIO */}
          {aba === 'inicio' && (
            <>
              <Titulo subtitulo="Acompanhe suas refeições e atividades.">
                Início
              </Titulo>

              <Cartao
                estilo={{
                  backgroundColor: VERDE_CLARO,
                  borderColor: '#D6EADB',
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 15,
                      backgroundColor: '#FFFFFF',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <MaterialCommunityIcons
                      name="hand-wave"
                      size={27}
                      color={VERDE}
                    />
                  </View>

                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text
                      style={{
                        fontSize: 17,
                        fontWeight: 'bold',
                        color: VERDE_ESCURO,
                      }}
                    >
                      Bem-vindo!
                    </Text>

                    <Text
                      style={{
                        fontSize: 12,
                        color: CINZA,
                        marginTop: 3,
                      }}
                    >
                      Confira o que acontece hoje na escola.
                    </Text>
                  </View>
                </View>
              </Cartao>

              <Pressable onPress={() => setAba('merenda')}>
                <Cartao>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View
                      style={{
                        width: 45,
                        height: 45,
                        borderRadius: 14,
                        backgroundColor: VERDE_CLARO,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialCommunityIcons
                        name="food-apple"
                        size={25}
                        color={VERDE}
                      />
                    </View>

                    <View style={{ flex: 1, marginLeft: 11 }}>
                      <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 15 }}>
                        Merenda de hoje
                      </Text>

                      <Text style={{ color: CINZA, fontSize: 12, marginTop: 4 }}>
                        {!cardapioHoje
                          ? 'Nenhum cardápio disponível para hoje.'
                          : confirmadoHoje
                          ? 'Sua merenda já foi confirmada.'
                          : 'Você ainda não confirmou sua merenda.'}
                      </Text>
                    </View>

                    <View
                      style={{
                        backgroundColor: confirmadoHoje ? VERDE_CLARO : '#FFF3E2',
                        paddingHorizontal: 9,
                        paddingVertical: 6,
                        borderRadius: 20,
                      }}
                    >
                      <Text
                        style={{
                          color: confirmadoHoje ? VERDE : '#A66A20',
                          fontSize: 10,
                          fontWeight: 'bold',
                        }}
                      >
                        {!cardapioHoje
                          ? 'INDISPONÍVEL'
                          : confirmadoHoje
                          ? 'CONFIRMADA'
                          : 'PENDENTE'}
                      </Text>
                    </View>
                  </View>
                </Cartao>
              </Pressable>

              <Pressable onPress={() => setAba('pedidos')}>
                <Cartao>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View
                      style={{
                        width: 45,
                        height: 45,
                        borderRadius: 14,
                        backgroundColor: '#EDEBFA',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialCommunityIcons
                        name="receipt-text-outline"
                        size={25}
                        color="#6655A5"
                      />
                    </View>

                    <View style={{ flex: 1, marginLeft: 11 }}>
                      <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 15 }}>
                        Pedido da cantina
                      </Text>

                      <Text style={{ color: CINZA, fontSize: 12, marginTop: 4 }}>
                        {pedidoMaisRecente
                          ? `Pedido #${pedidoMaisRecente.id_pedido} · ${pedidoMaisRecente.status}`
                          : 'Você ainda não realizou pedidos.'}
                      </Text>
                    </View>

                    <MaterialCommunityIcons
                      name="chevron-right"
                      size={23}
                      color={VERDE}
                    />
                  </View>
                </Cartao>
              </Pressable>

              <Text
                style={{
                  fontSize: 17,
                  fontWeight: 'bold',
                  color: VERDE_ESCURO,
                  marginBottom: 12,
                  marginTop: 3,
                }}
              >
                Acesso rápido
              </Text>

              <Pressable onPress={() => setAba('merenda')}>
                <Cartao>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 16,
                        backgroundColor: VERDE_CLARO,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialCommunityIcons
                        name="food-apple"
                        size={29}
                        color={VERDE}
                      />
                    </View>

                    <View style={{ flex: 1, marginLeft: 13 }}>
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: VERDE_ESCURO }}>
                        Merenda do dia
                      </Text>

                      <Text style={{ fontSize: 12, color: CINZA, marginTop: 4 }}>
                        Consulte o cardápio e confirme sua refeição.
                      </Text>
                    </View>

                    <MaterialCommunityIcons name="chevron-right" size={25} color={VERDE} />
                  </View>
                </Cartao>
              </Pressable>

              <Pressable onPress={() => setAba('cantina')}>
                <Cartao>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 16,
                        backgroundColor: '#FFF3E2',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialCommunityIcons name="store" size={29} color="#B87928" />
                    </View>

                    <View style={{ flex: 1, marginLeft: 13 }}>
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: VERDE_ESCURO }}>
                        Cantina
                      </Text>

                      <Text style={{ fontSize: 12, color: CINZA, marginTop: 4 }}>
                        Veja os produtos e faça seu pedido.
                      </Text>
                    </View>

                    <MaterialCommunityIcons name="chevron-right" size={25} color={VERDE} />
                  </View>
                </Cartao>
              </Pressable>

              <Pressable onPress={() => setAba('pedidos')}>
                <Cartao>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 16,
                        backgroundColor: '#EDEBFA',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialCommunityIcons
                        name="receipt-text-outline"
                        size={27}
                        color="#6655A5"
                      />
                    </View>

                    <View style={{ flex: 1, marginLeft: 13 }}>
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: VERDE_ESCURO }}>
                        Meus pedidos
                      </Text>

                      <Text style={{ fontSize: 12, color: CINZA, marginTop: 4 }}>
                        Acompanhe seus pedidos realizados.
                      </Text>
                    </View>

                    <MaterialCommunityIcons name="chevron-right" size={25} color={VERDE} />
                  </View>
                </Cartao>
              </Pressable>

              <View
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: 16,
                  padding: 15,
                  borderWidth: 1,
                  borderColor: '#E6EEE7',
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <MaterialCommunityIcons name="receipt" size={23} color={VERDE} />

                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold' }}>
                    Seus pedidos
                  </Text>

                  <Text style={{ color: CINZA, fontSize: 12, marginTop: 3 }}>
                    {pedidos.length} pedido(s) registrado(s).
                  </Text>
                </View>

                <Text style={{ color: VERDE, fontSize: 20, fontWeight: 'bold' }}>
                  {pedidos.length}
                </Text>
              </View>
            </>
          )}

          {/* CANTINA */}
          {aba === 'cantina' && (
            <>
              <BotaoVoltar />

              <Titulo subtitulo="Escolha seus produtos e monte seu pedido.">
                Cantina
              </Titulo>

              {/* CARRINHO NO TOPO */}
              <Cartao estilo={{ borderColor: '#D5E8D9', borderWidth: 1.5 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <MaterialCommunityIcons name="cart-outline" size={25} color={VERDE} />

                  <Text style={{ fontSize: 17, fontWeight: 'bold', color: VERDE_ESCURO, marginLeft: 8 }}>
                    Meu carrinho
                  </Text>

                  <View
                    style={{
                      marginLeft: 'auto',
                      backgroundColor: VERDE_CLARO,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 20,
                    }}
                  >
                    <Text style={{ color: VERDE, fontSize: 11, fontWeight: 'bold' }}>
                      {quantidadeItens} item(ns)
                    </Text>
                  </View>
                </View>

                {carrinho.length === 0 ? (
                  <Text style={{ color: CINZA, fontSize: 13, paddingVertical: 8 }}>
                    Seu carrinho está vazio. Adicione algum produto abaixo.
                  </Text>
                ) : (
                  carrinho.map(item => (
                    <View
                      key={item.id_produto}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 12,
                        borderBottomWidth: 1,
                        borderBottomColor: '#EDF1ED',
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontWeight: 'bold', color: VERDE_ESCURO }}>
                          {item.Nome}
                        </Text>

                        <Text style={{ color: CINZA, fontSize: 12, marginTop: 3 }}>
                          {formatarPreco(item.Preco * item.quantidade)}
                        </Text>
                      </View>

                      <Pressable onPress={() => alterarQuantidade(item.id_produto, -1)}>
                        <MaterialCommunityIcons name="minus-circle" size={25} color={VERDE} />
                      </Pressable>

                      <Text style={{ marginHorizontal: 12, fontWeight: 'bold', color: VERDE_ESCURO }}>
                        {item.quantidade}
                      </Text>

                      <Pressable onPress={() => adicionarCarrinho(item)}>
                        <MaterialCommunityIcons name="plus-circle" size={25} color={VERDE} />
                      </Pressable>
                    </View>
                  ))
                )}

                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 17,
                  }}
                >
                  <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 16 }}>
                    Total
                  </Text>

                  <Text style={{ color: VERDE, fontWeight: 'bold', fontSize: 21 }}>
                    {formatarPreco(total)}
                  </Text>
                </View>

                <Pressable
                  onPress={finalizarPedido}
                  disabled={carrinho.length === 0}
                  style={{
                    backgroundColor: carrinho.length === 0 ? '#AAB9AE' : VERDE,
                    padding: 15,
                    borderRadius: 12,
                    alignItems: 'center',
                    marginTop: 15,
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 }}>
                    Finalizar pedido
                  </Text>
                </Pressable>
              </Cartao>

              {/* PESQUISA DE PRODUTOS */}
              <Text
                style={{
                  color: VERDE_ESCURO,
                  fontWeight: 'bold',
                  fontSize: 17,
                  marginBottom: 10,
                }}
              >
                Encontrar um lanche
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: '#DCE9DE',
                  borderRadius: 13,
                  paddingHorizontal: 13,
                  marginBottom: 14,
                }}
              >
                <MaterialCommunityIcons
                  name="magnify"
                  size={23}
                  color={CINZA}
                />

                <TextInput
                  value={pesquisaProduto}
                  onChangeText={setPesquisaProduto}
                  placeholder="Pesquisar produto..."
                  placeholderTextColor="#89938B"
                  style={{
                    flex: 1,
                    paddingVertical: 13,
                    paddingHorizontal: 9,
                    color: VERDE_ESCURO,
                    fontSize: 14,
                  }}
                  returnKeyType="search"
                  autoCapitalize="none"
                />

                {pesquisaProduto.length > 0 && (
                  <Pressable onPress={() => setPesquisaProduto('')}>
                    <MaterialCommunityIcons
                      name="close-circle"
                      size={21}
                      color={CINZA}
                    />
                  </Pressable>
                )}
              </View>

              {/* ORDENAÇÃO */}
              <Text
                style={{
                  color: VERDE_ESCURO,
                  fontWeight: 'bold',
                  fontSize: 14,
                  marginBottom: 9,
                }}
              >
                Organizar produtos
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 17,
                }}
              >
                {[
                  { valor: 'padrao', texto: 'Padrão', icone: 'sort' },
                  { valor: 'menor', texto: 'Menor preço', icone: 'sort-ascending' },
                  { valor: 'maior', texto: 'Maior preço', icone: 'sort-descending' },
                  { valor: 'nome', texto: 'A–Z', icone: 'sort-alphabetical-ascending' },
                ].map(opcao => {
                  const selecionado = ordemProdutos === opcao.valor;

                  return (
                    <Pressable
                      key={opcao.valor}
                      onPress={() => setOrdemProdutos(opcao.valor)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: selecionado ? VERDE : '#FFFFFF',
                        borderWidth: 1,
                        borderColor: selecionado ? VERDE : '#DCE9DE',
                        paddingHorizontal: 11,
                        paddingVertical: 9,
                        borderRadius: 10,
                      }}
                    >
                      <MaterialCommunityIcons
                        name={opcao.icone}
                        size={16}
                        color={selecionado ? '#FFFFFF' : VERDE}
                      />

                      <Text
                        style={{
                          color: selecionado ? '#FFFFFF' : VERDE_ESCURO,
                          fontSize: 11,
                          fontWeight: 'bold',
                          marginLeft: 5,
                        }}
                      >
                        {opcao.texto}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* LISTA DE PRODUTOS */}
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                  marginTop: 2,
                }}
              >
                <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 16 }}>
                  Produtos disponíveis
                </Text>

                <Text style={{ color: CINZA, fontSize: 12 }}>
                  {produtosExibidos.length} produto(s)
                </Text>
              </View>

              {produtosExibidos.length === 0 ? (
                <Cartao>
                  <MaterialCommunityIcons
                    name={produtos.length === 0 ? 'store-off-outline' : 'magnify'}
                    size={32}
                    color={CINZA}
                  />

                  <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', marginTop: 8 }}>
                    {produtos.length === 0
                      ? 'Nenhum produto disponível'
                      : 'Nenhum produto encontrado'}
                  </Text>

                  <Text style={{ color: CINZA, marginTop: 5 }}>
                    {produtos.length === 0
                      ? 'Não há produtos disponíveis no momento.'
                      : 'Tente pesquisar usando outro nome.'}
                  </Text>
                </Cartao>
              ) : (
                produtosExibidos.map(produto => (
                  <Cartao key={produto.id_produto}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      {produto.imagem_uri ? (
                        <Image
                          source={{ uri: produto.imagem_uri }}
                          style={{
                            width: 76,
                            height: 76,
                            borderRadius: 14,
                            backgroundColor: VERDE_CLARO,
                          }}
                          resizeMode="cover"
                          onError={() => console.log(
                            'Não foi possível carregar a imagem do produto:',
                            produto.imagem_uri
                          )}
                        />
                      ) : (
                        <View
                          style={{
                            width: 76,
                            height: 76,
                            borderRadius: 14,
                            backgroundColor: VERDE_CLARO,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <MaterialCommunityIcons name="food" size={30} color={VERDE} />
                        </View>
                      )}

                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={{ fontSize: 16, fontWeight: 'bold', color: VERDE_ESCURO }}>
                          {produto.Nome}
                        </Text>

                        <Text style={{ fontSize: 15, color: VERDE, fontWeight: 'bold', marginTop: 4 }}>
                          {formatarPreco(produto.Preco)}
                        </Text>

                        <Text style={{ color: CINZA, fontSize: 11, marginTop: 3 }}>
                          Estoque: {produto.Quantidade_estoque}
                        </Text>
                      </View>
                    </View>

                    <Pressable
                      onPress={() => adicionarCarrinho(produto)}
                      style={{
                        backgroundColor: VERDE,
                        borderRadius: 11,
                        padding: 12,
                        alignItems: 'center',
                        marginTop: 14,
                        flexDirection: 'row',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialCommunityIcons name="plus" size={19} color="#FFFFFF" />

                      <Text style={{ color: '#FFFFFF', fontWeight: 'bold', marginLeft: 6 }}>
                        Adicionar ao carrinho
                      </Text>
                    </Pressable>
                  </Cartao>
                ))
              )}
            </>
          )}

          {/* PEDIDOS */}
          {aba === 'pedidos' && (
            <>
              <BotaoVoltar />

              <Titulo subtitulo="Acompanhe a situação e os produtos dos seus pedidos.">
                Meus pedidos
              </Titulo>

              {pedidos.length === 0 ? (
                <Cartao>
                  <MaterialCommunityIcons
                    name="receipt-text-outline"
                    size={36}
                    color={VERDE}
                  />

                  <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 16, marginTop: 12 }}>
                    Nenhum pedido ainda
                  </Text>

                  <Text style={{ color: CINZA, marginTop: 5 }}>
                    Seus pedidos realizados aparecerão aqui.
                  </Text>
                </Cartao>
              ) : (
                pedidos.map(pedido => {
                  const expandido = pedidosExpandidos.includes(pedido.id_pedido);

                  return (
                    <Cartao key={pedido.id_pedido}>
                      {/* CABEÇALHO DO PEDIDO */}
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <Text style={{ fontWeight: 'bold', fontSize: 17, color: VERDE_ESCURO }}>
                          Pedido #{pedido.id_pedido}
                        </Text>

                        <View
                          style={{
                            backgroundColor:
                              pedido.status === 'CANCELADO'
                                ? '#FCECEC'
                                : pedido.status === 'PRONTO'
                                ? '#E4F4E8'
                                : '#FFF3E2',
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 20,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: 'bold',
                              color:
                                pedido.status === 'CANCELADO'
                                  ? '#B3261E'
                                  : pedido.status === 'PRONTO'
                                  ? VERDE
                                  : '#A66A20',
                            }}
                          >
                            {pedido.status}
                          </Text>
                        </View>
                      </View>

                      <Text style={{ color: CINZA, marginTop: 12, fontSize: 12 }}>
                        Data: {formatarDataPedido(pedido.data_hora_pedido)}
                      </Text>

                      {/* RESUMO DO PEDIDO */}
                      <View
                        style={{
                          backgroundColor: FUNDO,
                          borderRadius: 12,
                          padding: 13,
                          marginTop: 13,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <View>
                            <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 13 }}>
                              {pedido.itens.length} produto(s) diferente(s)
                            </Text>

                            <Text style={{ color: CINZA, fontSize: 11, marginTop: 3 }}>
                              {pedido.quantidade_itens} unidade(s) no pedido
                            </Text>
                          </View>

                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={{ color: CINZA, fontSize: 11 }}>
                              Total
                            </Text>

                            <Text style={{ color: VERDE, fontSize: 18, fontWeight: 'bold', marginTop: 2 }}>
                              {formatarPreco(pedido.total)}
                            </Text>
                          </View>
                        </View>

                        <Pressable
                          onPress={() => alternarDetalhesPedido(pedido.id_pedido)}
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderTopWidth: 1,
                            borderTopColor: '#DCE9DE',
                            marginTop: 12,
                            paddingTop: 11,
                          }}
                        >
                          <Text style={{ color: VERDE, fontWeight: 'bold', fontSize: 12 }}>
                            {expandido ? 'Ocultar detalhes' : 'Ver produtos do pedido'}
                          </Text>

                          <MaterialCommunityIcons
                            name={expandido ? 'chevron-up' : 'chevron-down'}
                            size={20}
                            color={VERDE}
                            style={{ marginLeft: 5 }}
                          />
                        </Pressable>
                      </View>

                      {/* DETALHES DOS PRODUTOS */}
                      {expandido && (
                        <View style={{ marginTop: 14 }}>
                          <Text
                            style={{
                              color: VERDE_ESCURO,
                              fontWeight: 'bold',
                              fontSize: 14,
                              marginBottom: 10,
                            }}
                          >
                            Produtos pedidos
                          </Text>

                          {pedido.itens.length === 0 ? (
                            <Text style={{ color: CINZA, fontSize: 12 }}>
                              Não foram encontrados produtos neste pedido.
                            </Text>
                          ) : (
                            pedido.itens.map((item, indice) => (
                              <View
                                key={item.id_item ?? `${item.id_produto}-${indice}`}
                                style={{
                                  paddingVertical: 11,
                                  borderBottomWidth: indice === pedido.itens.length - 1 ? 0 : 1,
                                  borderBottomColor: '#EDF1ED',
                                }}
                              >
                                <Text
                                  style={{
                                    color: VERDE_ESCURO,
                                    fontWeight: 'bold',
                                    fontSize: 13,
                                  }}
                                >
                                  {item.nome_produto}
                                </Text>

                                <View
                                  style={{
                                    flexDirection: 'row',
                                    justifyContent: 'space-between',
                                    marginTop: 6,
                                  }}
                                >
                                  <Text style={{ color: CINZA, fontSize: 11 }}>
                                    {item.quantidade}x {formatarPreco(item.preco_unitario)}
                                  </Text>

                                  <Text style={{ color: VERDE_ESCURO, fontWeight: '600', fontSize: 12 }}>
                                    {formatarPreco(item.subtotal)}
                                  </Text>
                                </View>
                              </View>
                            ))
                          )}

                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              borderTopWidth: 1,
                              borderTopColor: '#DCE9DE',
                              paddingTop: 12,
                              marginTop: 5,
                            }}
                          >
                            <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold' }}>
                              Total do pedido
                            </Text>

                            <Text style={{ color: VERDE, fontWeight: 'bold', fontSize: 16 }}>
                              {formatarPreco(pedido.total)}
                            </Text>
                          </View>
                        </View>
                      )}

                      {/* CANCELAMENTO */}
                      {pedido.status === 'PENDENTE' && (
                        <Pressable
                          onPress={() => cancelarPedido(pedido.id_pedido)}
                          style={{
                            backgroundColor: '#FCECEC',
                            padding: 12,
                            borderRadius: 11,
                            marginTop: 14,
                            alignItems: 'center',
                          }}
                        >
                          <Text style={{ color: '#B3261E', fontWeight: 'bold' }}>
                            Cancelar pedido
                          </Text>
                        </Pressable>
                      )}
                    </Cartao>
                  );
                })
              )}
            </>
          )}
        </ScrollView>
      )}

      {/* CANTINA: LISTA VIRTUALIZADA DE PRODUTOS */}
      {aba === 'cantina' && (
        <FlatList
          data={produtosExibidos}
          keyExtractor={produto => String(produto.id_produto)}
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: 19,
            paddingBottom: 28,
            flexGrow: 1,
          }}
          initialNumToRender={6}
          maxToRenderPerBatch={5}
          windowSize={5}
          updateCellsBatchingPeriod={80}
          removeClippedSubviews={false}
          ListHeaderComponent={(
            <View>
              {atualizando && (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <ActivityIndicator size="small" color={VERDE} />
                  <Text style={{ color: CINZA, fontSize: 11, marginLeft: 7 }}>
                    Atualizando informações...
                  </Text>
                </View>
              )}

              <BotaoVoltar />

              <Titulo subtitulo="Escolha seus produtos e monte seu pedido.">
                Cantina
              </Titulo>

              {/* CARRINHO NO TOPO */}
              <Cartao estilo={{ borderColor: '#D5E8D9', borderWidth: 1.5 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <MaterialCommunityIcons name="cart-outline" size={25} color={VERDE} />
                  <Text style={{ fontSize: 17, fontWeight: 'bold', color: VERDE_ESCURO, marginLeft: 8 }}>
                    Meu carrinho
                  </Text>
                  <View style={{ marginLeft: 'auto', backgroundColor: VERDE_CLARO, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 }}>
                    <Text style={{ color: VERDE, fontSize: 11, fontWeight: 'bold' }}>
                      {quantidadeItens} item(ns)
                    </Text>
                  </View>
                </View>

                {carrinho.length === 0 ? (
                  <Text style={{ color: CINZA, fontSize: 13, paddingVertical: 8 }}>
                    Seu carrinho está vazio. Adicione algum produto abaixo.
                  </Text>
                ) : (
                  carrinho.map(item => (
                    <View key={item.id_produto} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#EDF1ED' }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontWeight: 'bold', color: VERDE_ESCURO }}>{item.Nome}</Text>
                        <Text style={{ color: CINZA, fontSize: 12, marginTop: 3 }}>
                          {formatarPreco(item.Preco * item.quantidade)}
                        </Text>
                      </View>
                      <Pressable onPress={() => alterarQuantidade(item.id_produto, -1)}>
                        <MaterialCommunityIcons name="minus-circle" size={25} color={VERDE} />
                      </Pressable>
                      <Text style={{ marginHorizontal: 12, fontWeight: 'bold', color: VERDE_ESCURO }}>
                        {item.quantidade}
                      </Text>
                      <Pressable onPress={() => adicionarCarrinho(item)}>
                        <MaterialCommunityIcons name="plus-circle" size={25} color={VERDE} />
                      </Pressable>
                    </View>
                  ))
                )}

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 17 }}>
                  <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 16 }}>Total</Text>
                  <Text style={{ color: VERDE, fontWeight: 'bold', fontSize: 21 }}>
                    {formatarPreco(total)}
                  </Text>
                </View>

                <Pressable
                  onPress={finalizarPedido}
                  disabled={carrinho.length === 0}
                  style={{ backgroundColor: carrinho.length === 0 ? '#AAB9AE' : VERDE, padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 15 }}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 }}>
                    Finalizar pedido
                  </Text>
                </Pressable>
              </Cartao>

              {/* PESQUISA DE PRODUTOS */}
              <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 17, marginBottom: 10 }}>
                Encontrar um lanche
              </Text>

              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DCE9DE', borderRadius: 13, paddingHorizontal: 13, marginBottom: 14 }}>
                <MaterialCommunityIcons name="magnify" size={23} color={CINZA} />
                <TextInput
                  value={pesquisaProduto}
                  onChangeText={setPesquisaProduto}
                  placeholder="Pesquisar produto..."
                  placeholderTextColor="#89938B"
                  style={{ flex: 1, paddingVertical: 13, paddingHorizontal: 9, color: VERDE_ESCURO, fontSize: 14 }}
                  returnKeyType="search"
                  autoCapitalize="none"
                />
                {pesquisaProduto.length > 0 && (
                  <Pressable onPress={() => setPesquisaProduto('')}>
                    <MaterialCommunityIcons name="close-circle" size={21} color={CINZA} />
                  </Pressable>
                )}
              </View>

              {/* ORDENAÇÃO */}
              <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 14, marginBottom: 9 }}>
                Organizar produtos
              </Text>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 17 }}>
                {[
                  { valor: 'padrao', texto: 'Padrão', icone: 'sort' },
                  { valor: 'menor', texto: 'Menor preço', icone: 'sort-ascending' },
                  { valor: 'maior', texto: 'Maior preço', icone: 'sort-descending' },
                  { valor: 'nome', texto: 'A–Z', icone: 'sort-alphabetical-ascending' },
                ].map(opcao => {
                  const selecionado = ordemProdutos === opcao.valor;
                  return (
                    <Pressable
                      key={opcao.valor}
                      onPress={() => setOrdemProdutos(opcao.valor)}
                      style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: selecionado ? VERDE : '#FFFFFF', borderWidth: 1, borderColor: selecionado ? VERDE : '#DCE9DE', paddingHorizontal: 11, paddingVertical: 9, borderRadius: 10 }}
                    >
                      <MaterialCommunityIcons name={opcao.icone} size={16} color={selecionado ? '#FFFFFF' : VERDE} />
                      <Text style={{ color: selecionado ? '#FFFFFF' : VERDE_ESCURO, fontSize: 11, fontWeight: 'bold', marginLeft: 5 }}>
                        {opcao.texto}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, marginTop: 2 }}>
                <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 16 }}>
                  Produtos disponíveis
                </Text>
                <Text style={{ color: CINZA, fontSize: 12 }}>
                  {produtosExibidos.length} produto(s)
                </Text>
              </View>
            </View>
          )}
          renderItem={renderProdutoCantina}
          ListEmptyComponent={(
            <Cartao>
              <MaterialCommunityIcons
                name={produtos.length === 0 ? 'store-off-outline' : 'magnify'}
                size={32}
                color={CINZA}
              />
              <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', marginTop: 8 }}>
                {produtos.length === 0 ? 'Nenhum produto disponível' : 'Nenhum produto encontrado'}
              </Text>
              <Text style={{ color: CINZA, marginTop: 5 }}>
                {produtos.length === 0
                  ? 'Não há produtos disponíveis no momento.'
                  : 'Tente pesquisar usando outro nome.'}
              </Text>
            </Cartao>
          )}
        />
      )}

      {/* PEDIDOS: LISTA VIRTUALIZADA */}
      {aba === 'pedidos' && (
        <FlatList
          data={pedidos}
          keyExtractor={pedido => String(pedido.id_pedido)}
          extraData={pedidosExpandidos}
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 19, paddingBottom: 28, flexGrow: 1 }}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
          updateCellsBatchingPeriod={50}
          removeClippedSubviews
          ListHeaderComponent={(
            <View>
              {atualizando && (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <ActivityIndicator size="small" color={VERDE} />
                  <Text style={{ color: CINZA, fontSize: 11, marginLeft: 7 }}>
                    Atualizando informações...
                  </Text>
                </View>
              )}
              <BotaoVoltar />
              <Titulo subtitulo="Acompanhe a situação e os produtos dos seus pedidos.">
                Meus pedidos
              </Titulo>
            </View>
          )}
          renderItem={({ item: pedido }) => {
            const expandido = pedidosExpandidos.includes(pedido.id_pedido);

            return (
              <Cartao>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: 'bold', fontSize: 17, color: VERDE_ESCURO }}>
                    Pedido #{pedido.id_pedido}
                  </Text>
                  <View style={{
                    backgroundColor: pedido.status === 'CANCELADO'
                      ? '#FCECEC'
                      : pedido.status === 'PRONTO'
                        ? '#E4F4E8'
                        : '#FFF3E2',
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 20,
                  }}>
                    <Text style={{
                      fontSize: 10,
                      fontWeight: 'bold',
                      color: pedido.status === 'CANCELADO'
                        ? '#B3261E'
                        : pedido.status === 'PRONTO'
                          ? VERDE
                          : '#A66A20',
                    }}>
                      {pedido.status}
                    </Text>
                  </View>
                </View>

                <Text style={{ color: CINZA, marginTop: 12, fontSize: 12 }}>
                  Data: {formatarDataPedido(pedido.data_hora_pedido)}
                </Text>

                <View style={{ backgroundColor: FUNDO, borderRadius: 12, padding: 13, marginTop: 13 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View>
                      <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 13 }}>
                        {pedido.itens.length} produto(s) diferente(s)
                      </Text>
                      <Text style={{ color: CINZA, fontSize: 11, marginTop: 3 }}>
                        {pedido.quantidade_itens} unidade(s) no pedido
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ color: CINZA, fontSize: 11 }}>Total</Text>
                      <Text style={{ color: VERDE, fontSize: 18, fontWeight: 'bold', marginTop: 2 }}>
                        {formatarPreco(pedido.total)}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => alternarDetalhesPedido(pedido.id_pedido)}
                    style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#DCE9DE', marginTop: 12, paddingTop: 11 }}
                  >
                    <Text style={{ color: VERDE, fontWeight: 'bold', fontSize: 12 }}>
                      {expandido ? 'Ocultar detalhes' : 'Ver produtos do pedido'}
                    </Text>
                    <MaterialCommunityIcons
                      name={expandido ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color={VERDE}
                      style={{ marginLeft: 5 }}
                    />
                  </Pressable>
                </View>

                {expandido && (
                  <View style={{ marginTop: 14 }}>
                    <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 14, marginBottom: 10 }}>
                      Produtos pedidos
                    </Text>
                    {pedido.itens.length === 0 ? (
                      <Text style={{ color: CINZA, fontSize: 12 }}>
                        Não foram encontrados produtos neste pedido.
                      </Text>
                    ) : (
                      pedido.itens.map((item, indice) => (
                        <View
                          key={item.id_item ?? `${item.id_produto}-${indice}`}
                          style={{ paddingVertical: 11, borderBottomWidth: indice === pedido.itens.length - 1 ? 0 : 1, borderBottomColor: '#EDF1ED' }}
                        >
                          <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 13 }}>
                            {item.nome_produto}
                          </Text>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                            <Text style={{ color: CINZA, fontSize: 11 }}>
                              {item.quantidade}x {formatarPreco(item.preco_unitario)}
                            </Text>
                            <Text style={{ color: VERDE_ESCURO, fontWeight: '600', fontSize: 12 }}>
                              {formatarPreco(item.subtotal)}
                            </Text>
                          </View>
                        </View>
                      ))
                    )}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#DCE9DE', paddingTop: 12, marginTop: 5 }}>
                      <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold' }}>
                        Total do pedido
                      </Text>
                      <Text style={{ color: VERDE, fontWeight: 'bold', fontSize: 16 }}>
                        {formatarPreco(pedido.total)}
                      </Text>
                    </View>
                  </View>
                )}

                {pedido.status === 'PENDENTE' && (
                  <Pressable
                    onPress={() => cancelarPedido(pedido.id_pedido)}
                    style={{ backgroundColor: '#FCECEC', padding: 12, borderRadius: 11, marginTop: 14, alignItems: 'center' }}
                  >
                    <Text style={{ color: '#B3261E', fontWeight: 'bold' }}>
                      Cancelar pedido
                    </Text>
                  </Pressable>
                )}
              </Cartao>
            );
          }}
          ListEmptyComponent={(
            <Cartao>
              <MaterialCommunityIcons name="receipt-text-outline" size={36} color={VERDE} />
              <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 16, marginTop: 12 }}>
                Nenhum pedido ainda
              </Text>
              <Text style={{ color: CINZA, marginTop: 5 }}>
                Seus pedidos realizados aparecerão aqui.
              </Text>
            </Cartao>
          )}
        />
      )}

      {/* MERENDA */}
      {aba === 'merenda' && (
        <FlatList
          data={cardapiosSemana}
          keyExtractor={item => String(item.id_cardapio)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: 19,
            paddingBottom: 28,
            flexGrow: 1,
          }}
          ListHeaderComponent={(
            <View>
              {atualizando && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}
                >
                  <ActivityIndicator size="small" color={VERDE} />

                  <Text style={{ color: CINZA, fontSize: 11, marginLeft: 7 }}>
                    Atualizando informações...
                  </Text>
                </View>
              )}

              <BotaoVoltar />

              <Titulo subtitulo="Confira as refeições disponíveis de hoje até sexta-feira.">
                Merendas da semana
              </Titulo>
            </View>
          )}
          ListEmptyComponent={(
            <Cartao>
              <MaterialCommunityIcons
                name="calendar-blank-outline"
                size={35}
                color={VERDE}
              />

              <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 16, marginTop: 12 }}>
                Nenhuma merenda cadastrada para esta semana
              </Text>

              <Text style={{ color: CINZA, marginTop: 6, lineHeight: 20 }}>
                Quando a cozinha cadastrar as refeições, elas aparecerão aqui do dia atual até sexta-feira.
              </Text>
            </Cartao>
          )}
          renderItem={({ item }) => {
            const estaConfirmado = !!item.confirmado;
            const ehHoje = item.data_cardapio === obterDataHoraLocal().slice(0, 10);

            return (
              <Cartao>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
                  <View
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 14,
                      backgroundColor: VERDE_CLARO,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <MaterialCommunityIcons
                      name="food-apple"
                      size={26}
                      color={VERDE}
                    />
                  </View>

                  <View style={{ flex: 1, marginLeft: 11 }}>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: VERDE_ESCURO }}>
                      {ehHoje
                        ? 'Merenda de hoje'
                        : formatarDataCardapio(item.data_cardapio)}
                    </Text>

                    <Text style={{ fontSize: 12, color: CINZA, marginTop: 3 }}>
                      {estaConfirmado
                        ? 'Presença confirmada'
                        : 'Confirmação pendente'}
                    </Text>
                  </View>

                  <View
                    style={{
                      backgroundColor: estaConfirmado ? VERDE_CLARO : '#FFF3E2',
                      paddingHorizontal: 9,
                      paddingVertical: 6,
                      borderRadius: 20,
                    }}
                  >
                    <Text
                      style={{
                        color: estaConfirmado ? VERDE : '#A66A20',
                        fontSize: 10,
                        fontWeight: 'bold',
                      }}
                    >
                      {estaConfirmado ? 'CONFIRMADA' : 'PENDENTE'}
                    </Text>
                  </View>
                </View>

                {item.imagem_uri ? (
                  <Image
                    source={{ uri: item.imagem_uri }}
                    style={{
                      width: '100%',
                      height: 190,
                      borderRadius: 14,
                      marginBottom: 14,
                      backgroundColor: VERDE_CLARO,
                    }}
                    resizeMode="cover"
                    onError={() => console.log(
                      'Não foi possível carregar a imagem do cardápio:',
                      item.imagem_uri
                    )}
                  />
                ) : null}

                <Text style={{ fontSize: 16, color: '#35463A', lineHeight: 24 }}>
                  {item.descricao}
                </Text>

                <Text style={{ color: CINZA, fontSize: 11, marginTop: 9 }}>
                  Última atualização: {formatarDataHoraAtualizacao(item.atualizado_em)}
                </Text>

                <View
                  style={{
                    backgroundColor: FUNDO,
                    padding: 12,
                    borderRadius: 12,
                    marginTop: 14,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <MaterialCommunityIcons
                    name="clock-outline"
                    size={20}
                    color={VERDE}
                  />

                  <Text style={{ color: CINZA, marginLeft: 8, fontSize: 13 }}>
                    Limite de confirmação: {item.horario_limite_confirmacao}
                  </Text>
                </View>

                <Pressable
                  onPress={() => confirmarMerenda(item)}
                  disabled={estaConfirmado}
                  style={{
                    backgroundColor: estaConfirmado ? '#AAB9AE' : VERDE,
                    padding: 15,
                    borderRadius: 13,
                    marginTop: 16,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 }}>
                    {estaConfirmado
                      ? 'Merenda confirmada'
                      : 'Confirmar minha merenda'}
                  </Text>
                </Pressable>
              </Cartao>
            );
          }}
        />
      )}
    </View>
  );
}

import { useEffect, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  Pressable,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getDatabase } from './database';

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

export default function AlunoScreen({ usuario, onSair }) {
  const [aba, setAba] = useState('inicio');
  const [produtos, setProdutos] = useState([]);
  const [cardapio, setCardapio] = useState(null);
  const [pedidos, setPedidos] = useState([]);
  const [carrinho, setCarrinho] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [confirmado, setConfirmado] = useState(false);
  const [atualizando, setAtualizando] = useState(false);

  // Pesquisa e ordenação da cantina
  const [pesquisaProduto, setPesquisaProduto] = useState('');
  const [ordemProdutos, setOrdemProdutos] = useState('padrao');

  const idAluno = usuario?.id_aluno;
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
      const dataHoje =
        `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;

      const menu = await db.getFirstAsync(
        `SELECT * FROM CardapioMerenda
         WHERE data_cardapio = ?`,
        [dataHoje]
      );

      const listaPedidos = await db.getAllAsync(
        `SELECT * FROM Pedido
         WHERE id_aluno = ?
         ORDER BY id_pedido DESC`,
        [idAluno]
      );

      const confirmacao = menu
        ? await db.getFirstAsync(
            `SELECT id_confirmacao FROM ConfirmacaoMerenda
             WHERE id_aluno = ? AND id_cardapio = ?`,
            [idAluno, menu.id_cardapio]
          )
        : null;

      setProdutos(listaProdutos);
      setCardapio(menu);
      setPedidos(listaPedidos);
      setConfirmado(!!confirmacao);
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

  function adicionarCarrinho(produto) {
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
  }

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

  // Filtra os produtos pelo nome e aplica a ordenação escolhida.
  const produtosExibidos = produtos
    .filter(produto =>
      String(produto.Nome || '')
        .toLowerCase()
        .includes(pesquisaProduto.trim().toLowerCase())
    )
    .sort((a, b) => {
      if (ordemProdutos === 'menor') {
        return Number(a.Preco) - Number(b.Preco);
      }

      if (ordemProdutos === 'maior') {
        return Number(b.Preco) - Number(a.Preco);
      }

      if (ordemProdutos === 'nome') {
        return String(a.Nome || '').localeCompare(
          String(b.Nome || ''),
          'pt-BR'
        );
      }

      return 0;
    });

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

  async function confirmarMerenda() {
    if (!cardapio) return;

    if (!idAluno) {
      Alert.alert('Erro', 'Não foi possível identificar sua conta.');
      return;
    }

    try {
      const agora = new Date();
      const [hora, minuto] =
        cardapio.horario_limite_confirmacao.split(':');

      const limite = new Date();
      limite.setHours(Number(hora), Number(minuto), 0, 0);

      if (agora > limite) {
        Alert.alert(
          'Prazo encerrado',
          'O horário para confirmar a merenda terminou.'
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
          cardapio.id_cardapio,
          obterDataHoraLocal(),
        ]
      );

      setConfirmado(true);
      Alert.alert('Confirmado!', 'Sua merenda foi confirmada.');
    } catch (erro) {
      Alert.alert(
        'Atenção',
        'Você já confirmou ou não foi possível registrar.'
      );
    }
  }

  function formatarPreco(valor) {
    return `R$ ${Number(valor).toFixed(2).replace('.', ',')}`;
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
                      {!cardapio
                        ? 'Nenhum cardápio disponível.'
                        : confirmado
                        ? 'Sua merenda já foi confirmada.'
                        : 'Você ainda não confirmou sua merenda.'}
                    </Text>
                  </View>

                  <View
                    style={{
                      backgroundColor: confirmado ? VERDE_CLARO : '#FFF3E2',
                      paddingHorizontal: 9,
                      paddingVertical: 6,
                      borderRadius: 20,
                    }}
                  >
                    <Text
                      style={{
                        color: confirmado ? VERDE : '#A66A20',
                        fontSize: 10,
                        fontWeight: 'bold',
                      }}
                    >
                      {!cardapio ? 'INDISPONÍVEL' : confirmado ? 'CONFIRMADA' : 'PENDENTE'}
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

        {/* MERENDA */}
        {aba === 'merenda' && (
          <>
            <BotaoVoltar />

            <Titulo subtitulo="Confira a refeição disponibilizada pela escola.">
              Merenda do dia
            </Titulo>

            {cardapio ? (
              <>
                <Cartao
                  estilo={{
                    backgroundColor: confirmado ? VERDE_CLARO : '#FFFFFF',
                    borderColor: confirmado ? '#CDE5D2' : '#E6EEE7',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <MaterialCommunityIcons
                      name={confirmado ? 'check-circle' : 'information-outline'}
                      size={25}
                      color={VERDE}
                    />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 15 }}>
                        {confirmado ? 'Merenda confirmada!' : 'Confirmação pendente'}
                      </Text>
                      <Text style={{ color: CINZA, fontSize: 12, marginTop: 3 }}>
                        {confirmado
                          ? 'Sua participação na merenda de hoje está registrada.'
                          : 'Confira o cardápio e confirme sua refeição.'}
                      </Text>
                    </View>
                  </View>
                </Cartao>

                <Cartao>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 17 }}>
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 15,
                        backgroundColor: VERDE_CLARO,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      <MaterialCommunityIcons name="food-apple" size={27} color={VERDE} />
                    </View>

                    <View style={{ marginLeft: 12 }}>
                      <Text style={{ fontSize: 17, fontWeight: 'bold', color: VERDE_ESCURO }}>
                        Cardápio de hoje
                      </Text>
                      <Text style={{ fontSize: 12, color: CINZA }}>
                        Refeição escolar
                      </Text>
                    </View>
                  </View>

                  <Text style={{ fontSize: 17, color: '#35463A', lineHeight: 25 }}>
                    {cardapio.descricao}
                  </Text>

                  <View
                    style={{
                      backgroundColor: FUNDO,
                      padding: 13,
                      borderRadius: 12,
                      marginTop: 17,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <MaterialCommunityIcons name="clock-outline" size={21} color={VERDE} />
                    <Text style={{ color: CINZA, marginLeft: 8, fontSize: 13 }}>
                      Limite de confirmação: {cardapio.horario_limite_confirmacao}
                    </Text>
                  </View>

                  <Pressable
                    onPress={confirmarMerenda}
                    disabled={confirmado}
                    style={{
                      backgroundColor: confirmado ? '#AAB9AE' : VERDE,
                      padding: 15,
                      borderRadius: 13,
                      marginTop: 18,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 }}>
                      {confirmado ? 'Merenda confirmada' : 'Confirmar minha merenda'}
                    </Text>
                  </Pressable>
                </Cartao>
              </>
            ) : (
              <Cartao>
                <MaterialCommunityIcons name="calendar-blank-outline" size={35} color={VERDE} />
                <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 16, marginTop: 12 }}>
                  Nenhum cardápio disponível
                </Text>
                <Text style={{ color: CINZA, marginTop: 6, lineHeight: 20 }}>
                  Ainda não existe um cardápio cadastrado para hoje.
                </Text>
              </Cartao>
            )}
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
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 14,
                        backgroundColor: VERDE_CLARO,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialCommunityIcons name="food" size={26} color={VERDE} />
                    </View>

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

            <Titulo subtitulo="Acompanhe a situação dos seus pedidos.">
              Meus pedidos
            </Titulo>

            {pedidos.length === 0 ? (
              <Cartao>
                <MaterialCommunityIcons name="receipt-text-outline" size={36} color={VERDE} />
                <Text style={{ color: VERDE_ESCURO, fontWeight: 'bold', fontSize: 16, marginTop: 12 }}>
                  Nenhum pedido ainda
                </Text>
                <Text style={{ color: CINZA, marginTop: 5 }}>
                  Seus pedidos realizados aparecerão aqui.
                </Text>
              </Cartao>
            ) : (
              pedidos.map(pedido => (
                <Cartao key={pedido.id_pedido}>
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
                    Data: {pedido.data_hora_pedido.replace('T', ' ')}
                  </Text>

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
              ))
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

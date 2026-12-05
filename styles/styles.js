
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({

  // =====================================
  // TELA INICIAL
  // =====================================

  tela: {
    flex: 1,
    backgroundColor: '#F3F8F4',
  },

  conteudo: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 65,
    paddingBottom: 190,
  },

  marca: {
    fontSize: 25,
    fontWeight: '900',
    color: '#205C40',
    marginTop: 4,
  },

  apresentacao: {
    alignItems: 'center',
    marginTop: 25,
  },

  titulo: {
    fontSize: 24,
    fontWeight: '900',
    color: '#205C40',
    textAlign: 'center',
  },

  subtitulo: {
    fontSize: 16,
    color: '#333333',
    textAlign: 'center',
    marginTop: 9,
  },

  divisor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 23,
  },

  linha: {
    width: 42,
    height: 2,
    backgroundColor: '#A7CDB1',
  },

  cartao: {
    width: '100%',
    maxWidth: 420,
    minHeight: 235,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#E1ECE4',
    padding: 20,
    marginBottom: 22,

    elevation: 4,
    shadowColor: '#345B43',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.10,
    shadowRadius: 8,
  },

  cartaoPressionado: {
    opacity: 0.88,
  },

  circuloIcone: {
    width: 125,
    height: 125,
    borderRadius: 63,
    backgroundColor: '#75B28A',
    alignItems: 'center',
    justifyContent: 'center',
  },

  nomePerfil: {
    fontSize: 32,
    fontWeight: '900',
    color: '#111111',
    marginTop: 12,
    textAlign: 'center',
  },

  descricao: {
    fontSize: 15,
    color: '#637267',
    marginTop: 7,
    textAlign: 'center',
    lineHeight: 21,
  },

  detalheVerde: {
    width: 55,
    height: 5,
    borderRadius: 5,
    backgroundColor: '#75B28A',
    marginTop: 13,
  },

  // ONDAS INFERIORES
  ondas: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 165,
    overflow: 'hidden',
  },

  onda: {
    position: 'absolute',
    width: '145%',
  },

  ondaClara: {
    height: 145,
    bottom: -84,
    left: '-20%',
    backgroundColor: '#DCEDE1',
    borderTopLeftRadius: 180,
    borderTopRightRadius: 140,
    transform: [{ rotate: '-6deg' }],
  },

  ondaMedia: {
    height: 125,
    bottom: -78,
    left: '-18%',
    backgroundColor: '#A9D1B5',
    borderTopLeftRadius: 160,
    borderTopRightRadius: 190,
    transform: [{ rotate: '4deg' }],
  },

  ondaVerde: {
    height: 105,
    bottom: -77,
    left: '-22%',
    backgroundColor: '#75B28A',
    borderTopLeftRadius: 180,
    borderTopRightRadius: 150,
    transform: [{ rotate: '-3deg' }],
  },

  // =====================================
  // LOGIN E CADASTRO
  // =====================================

  authTela: {
    flex: 1,
    backgroundColor: '#F3F8F4',
  },

  // BOTÃO VOLTAR - MANTIDO COMO ESTAVA
  authVoltarFixo: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    minHeight: 62,
    marginHorizontal: 23,
    marginTop: 44,
    marginBottom: 5,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DCEBE0',
    gap: 12,

    elevation: 2,
    shadowColor: '#345B43',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },

  authVoltarIcone: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#E3F0E6',
    alignItems: 'center',
    justifyContent: 'center',
  },

  authVoltarTitulo: {
    fontSize: 15,
    fontWeight: '900',
    color: '#286B4D',
  },

  authVoltarSubtitulo: {
    fontSize: 12,
    color: '#718075',
    marginTop: 2,
  },

  // CONTEÚDO DA AUTENTICAÇÃO
  authConteudo: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 23,
    paddingTop: 12,
    paddingBottom: 160,
  },

  // ÍCONE DO PERFIL
  authIconePerfil: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#75B28A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  // TÍTULOS
  authTitulo: {
    fontSize: 26,
    fontWeight: '900',
    color: '#205C40',
    textAlign: 'center',
  },

  authSubtitulo: {
    fontSize: 15,
    color: '#637267',
    marginTop: 7,
    textAlign: 'center',
  },

  // DIVISOR
  authDivisor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 19,
  },

  authLinha: {
    width: 45,
    height: 2,
    backgroundColor: '#A7CDB1',
  },

  // CARTÃO DO FORMULÁRIO
  authCartao: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#E1ECE4',
    padding: 21,

    elevation: 4,
    shadowColor: '#345B43',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.09,
    shadowRadius: 9,
  },

  // CAMPOS
  grupoCampo: {
    width: '100%',
    marginBottom: 18,
  },

  labelCampo: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#245D43',
    marginBottom: 8,
  },

  inputContainer: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FBF8',
    borderWidth: 1,
    borderColor: '#D8E7DC',
    borderRadius: 14,
    paddingHorizontal: 14,
    gap: 11,
  },

  input: {
    flex: 1,
    minWidth: 0,
    height: 54,
    fontSize: 15,
    color: '#172B20',
    paddingVertical: 0,
  },

  // TIPO DE ACESSO DO FUNCIONÁRIO
  authOpcoesArea: {
    flexDirection: 'row',
    gap: 10,
  },

  authBotaoArea: {
    flex: 1,
    minHeight: 55,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#F8FBF8',
    borderWidth: 1,
    borderColor: '#D8E7DC',
    borderRadius: 14,
  },

  authAreaSelecionada: {
    backgroundColor: '#DCEDE1',
    borderColor: '#286B4D',
    borderWidth: 2,
  },

  authTextoArea: {
    color: '#245D43',
    fontSize: 14,
    fontWeight: 'bold',
  },

  // BOTÃO PRINCIPAL
  authBotaoPrincipal: {
    minHeight: 57,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#286B4D',
    borderRadius: 15,
    marginTop: 7,
    elevation: 3,
  },

  authTextoBotao: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },

  // ALTERNAR LOGIN E CADASTRO
  authAlternar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },

  authTextoAlternar: {
    color: '#637267',
    fontSize: 14,
  },

  authLink: {
    color: '#286B4D',
    fontSize: 14,
    fontWeight: '900',
  },

});

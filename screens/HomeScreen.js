import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { styles } from '../styles/styles';

// Cartão de seleção de perfil.
function CartaoPerfil({ perfil, descricao, icone, aoSelecionar }) {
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
        <MaterialCommunityIcons name={icone} size={76} color="#174B36" />
      </View>

      <Text style={styles.nomePerfil}>{perfil}</Text>
      <Text style={styles.descricao}>{descricao}</Text>
      <View style={styles.detalheVerde} />
    </Pressable>
  );
}

// Tela inicial de escolha do perfil.
export default function HomeScreen({ onSelecionarPerfil }) {
  const { width } = useWindowDimensions();
  const tamanhoLogo = Math.min(width * 0.38, 150);

  return (
    <View style={styles.tela}>
      <View pointerEvents="none" style={styles.ondas}>
        <View style={[styles.onda, styles.ondaClara]} />
        <View style={[styles.onda, styles.ondaMedia]} />
        <View style={[styles.onda, styles.ondaVerde]} />
      </View>

      <ScrollView
        contentContainerStyle={styles.conteudo}
        showsVerticalScrollIndicator={false}
      >
        <Image
          source={require('../assets/logo.png')}
          style={{ width: tamanhoLogo, height: tamanhoLogo }}
          resizeMode="contain"
        />

        <Text style={styles.marca}>NutriSchool</Text>

        <View style={styles.apresentacao}>
          <Text style={styles.titulo}>Bem-vindo ao NutriSchool!</Text>
          <Text style={styles.subtitulo}>
            Selecione seu perfil para continuar.
          </Text>
        </View>

        <View style={styles.divisor}>
          <View style={styles.linha} />
          <MaterialCommunityIcons name="leaf" size={25} color="#75B28A" />
          <View style={styles.linha} />
        </View>

        <CartaoPerfil
          perfil="Aluno"
          descricao="Acesse o cardápio e confira suas refeições."
          icone="school-outline"
          aoSelecionar={() => onSelecionarPerfil('Aluno')}
        />

        <CartaoPerfil
          perfil="Funcionário"
          descricao="Cadastre e gerencie os cardápios da merenda."
          icone="chef-hat"
          aoSelecionar={() => onSelecionarPerfil('Funcionário')}
        />
      </ScrollView>
    </View>
  );
}

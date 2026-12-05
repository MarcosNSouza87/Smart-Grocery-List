import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Alert } from '../../services/alert';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'expo-router';
import { ShoppingBag, Envelope, Lock } from 'phosphor-react-native';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const router = useRouter();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Erro', 'Preencha o e-mail e a senha.');
      return;
    }

    try {
      setLoading(true);
      await signIn(email, password);
    } catch (error: any) {
      Alert.alert('Falha no Login', error.message || 'Verifique suas credenciais.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#090D16', justifyContent: 'center', padding: 24 }}>
      {/* Logo / Header */}
      <View style={{ alignItems: 'center', marginBottom: 40 }}>
        <View style={{ backgroundColor: '#1E293B', padding: 16, borderRadius: 24, marginBottom: 16 }}>
          <ShoppingBag size={40} color="#10B981" weight="duotone" />
        </View>
        <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: 'bold' }}>Bem-vindo de volta</Text>
        <Text style={{ color: '#94A3B8', fontSize: 14, marginTop: 4 }}>Entre na sua Smart Grocery List</Text>
      </View>

      {/* Input Email */}
      <View style={{ marginBottom: 16 }}>
        <Text style={{ color: '#94A3B8', fontSize: 14, marginBottom: 8, fontWeight: '600' }}>E-mail</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', borderRadius: 12, borderWidth: 1, borderColor: '#334155', paddingHorizontal: 16 }}>
          <Envelope size={20} color="#64748B" />
          <TextInput
            style={{ flex: 1, color: '#FFFFFF', paddingVertical: 14, paddingHorizontal: 12, fontSize: 16 }}
            placeholder="seu@email.com"
            placeholderTextColor="#64748B"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        </View>
      </View>

      {/* Input Senha */}
      <View style={{ marginBottom: 24 }}>
        <Text style={{ color: '#94A3B8', fontSize: 14, marginBottom: 8, fontWeight: '600' }}>Senha</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', borderRadius: 12, borderWidth: 1, borderColor: '#334155', paddingHorizontal: 16 }}>
          <Lock size={20} color="#64748B" />
          <TextInput
            style={{ flex: 1, color: '#FFFFFF', paddingVertical: 14, paddingHorizontal: 12, fontSize: 16 }}
            placeholder="Sua senha secreta"
            placeholderTextColor="#64748B"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>
      </View>

      {/* Botão Entrar */}
      <TouchableOpacity
        style={{ backgroundColor: '#10B981', paddingVertical: 16, borderRadius: 12, justifyContent: 'center', alignItems: 'center' }}
        onPress={handleLogin}
        disabled={loading}
        activeOpacity={0.8}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' }}>Entrar</Text>
        )}
      </TouchableOpacity>

      {/* Botão para ir para a Tela de Cadastro */}
      <TouchableOpacity 
        style={{ marginTop: 20, alignItems: 'center' }}
        onPress={() => router.push('/(auth)/register' as any)}
      >
        <Text style={{ color: '#94A3B8', fontSize: 14 }}>
          Não tem uma conta? <Text style={{ color: '#10B981', fontWeight: 'bold' }}>Cadastre-se</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
}
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Alert } from '../../services/alert';
import { useRouter } from 'expo-router';
import { apiFetch } from '../../services/api';
import { ShoppingBag, Envelope, Lock, User as UserIcon, ArrowLeft } from 'phosphor-react-native';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleRegister = async () => {
    if (!name || !email || !password) {
      Alert.alert('Erro', 'Preencha todos os campos para se cadastrar.');
      return;
    }

    try {
      setLoading(true);
      await apiFetch('/users', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });

      Alert.alert('Sucesso!', 'Conta criada com sucesso. Faça login para continuar.');
      router.back();
    } catch (error: any) {
      Alert.alert('Falha no Cadastro', error.message || 'Não foi possível criar a conta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#090D16', justifyContent: 'center', padding: 24 }}>
      {/* Voltar para o Login */}
      <TouchableOpacity 
        style={{ position: 'absolute', top: 60, left: 24, flexDirection: 'row', alignItems: 'center' }}
        onPress={() => router.back()}
      >
        <ArrowLeft size={20} color="#10B981" />
        <Text style={{ color: '#10B981', marginLeft: 8, fontWeight: '600' }}>Voltar</Text>
      </TouchableOpacity>

      {/* Header */}
      <View style={{ alignItems: 'center', marginBottom: 32 }}>
        <View style={{ backgroundColor: '#1E293B', padding: 16, borderRadius: 24, marginBottom: 16 }}>
          <ShoppingBag size={40} color="#10B981" weight="duotone" />
        </View>
        <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: 'bold' }}>Criar Conta</Text>
        <Text style={{ color: '#94A3B8', fontSize: 14, marginTop: 4 }}>Junte-se à Smart Grocery List</Text>
      </View>

      {/* Input Nome */}
      <View style={{ marginBottom: 16 }}>
        <Text style={{ color: '#94A3B8', fontSize: 14, marginBottom: 8, fontWeight: '600' }}>Nome completo</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', borderRadius: 12, borderWidth: 1, borderColor: '#334155', paddingHorizontal: 16 }}>
          <UserIcon size={20} color="#64748B" />
          <TextInput
            style={{ flex: 1, color: '#FFFFFF', paddingVertical: 14, paddingHorizontal: 12, fontSize: 16 }}
            placeholder="Seu nome"
            placeholderTextColor="#64748B"
            value={name}
            onChangeText={setName}
          />
        </View>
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

      {/* Botão Cadastrar */}
      <TouchableOpacity
        style={{ backgroundColor: '#10B981', paddingVertical: 16, borderRadius: 12, justifyContent: 'center', alignItems: 'center' }}
        onPress={handleRegister}
        disabled={loading}
        activeOpacity={0.8}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' }}>Cadastrar</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
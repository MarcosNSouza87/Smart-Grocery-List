import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Alert } from '../../../services/alert';
import { apiFetch, ApiError } from '../../../services/api';
import { ShoppingList } from '../../../types';
import { ArrowLeft, UsersThree } from 'phosphor-react-native';

export default function JoinListScreen() {
  const router = useRouter();
  // Filled in when the screen is opened from an invite link
  const { code: initialCode } = useLocalSearchParams<{ code?: string }>();
  const [code, setCode] = useState(initialCode ?? '');
  const [loading, setLoading] = useState(false);

  const handleJoin = async () => {
    if (!code.trim() || loading) return;

    try {
      setLoading(true);
      const list = await apiFetch<ShoppingList>('/lists/join', {
        method: 'POST',
        body: JSON.stringify({ code: code.trim() }),
      });
      router.replace(`/(app)/lists/${list.id}` as any);
    } catch (error: any) {
      const invalid = error instanceof ApiError && error.status === 404;
      Alert.alert('Erro', invalid ? 'Código inválido ou expirado.' : error.message || 'Não foi possível entrar na lista.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#090D16', padding: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 32, marginTop: 10 }}>
        <TouchableOpacity onPress={() => router.back()} style={{ backgroundColor: '#1E293B', padding: 10, borderRadius: 12 }} accessibilityLabel="Voltar">
          <ArrowLeft size={20} color="#10B981" />
        </TouchableOpacity>
        <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginLeft: 16 }}>Entrar em uma lista</Text>
      </View>

      <View style={{ alignItems: 'center', marginBottom: 24 }}>
        <View style={{ backgroundColor: '#1E293B', padding: 16, borderRadius: 24, marginBottom: 16 }}>
          <UsersThree size={40} color="#10B981" weight="duotone" />
        </View>
        <Text style={{ color: '#94A3B8', fontSize: 14, textAlign: 'center' }}>
          Digite o código que o dono da lista enviou para você.
        </Text>
      </View>

      <TextInput
        style={{ backgroundColor: '#1E293B', color: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#334155', paddingVertical: 16, fontSize: 28, fontWeight: 'bold', textAlign: 'center', letterSpacing: 6, marginBottom: 16 }}
        accessibilityLabel="Código de convite"
        placeholder="ABC234"
        placeholderTextColor="#475569"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={12}
        value={code}
        onChangeText={setCode}
        onSubmitEditing={handleJoin}
      />

      <TouchableOpacity
        style={{ backgroundColor: '#10B981', paddingVertical: 16, borderRadius: 12, alignItems: 'center' }}
        onPress={handleJoin}
        disabled={loading}
        activeOpacity={0.8}
      >
        {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' }}>Entrar na lista</Text>}
      </TouchableOpacity>
    </View>
  );
}

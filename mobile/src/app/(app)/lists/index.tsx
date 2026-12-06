import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { Alert } from '../../../services/alert';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../../context/AuthContext';
import { apiFetch } from '../../../services/api';
import { ShoppingList } from '../../../types';
import { SignOut, Plus, ListBullets, Trash, UsersThree } from 'phosphor-react-native';

export default function ListsScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const openList = (id: string) => router.push(`/(app)/lists/${id}` as any);

  const fetchLists = useCallback(async () => {
    try {
      setLists(await apiFetch<ShoppingList[]>('/lists'));
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Não foi possível carregar as listas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchLists();
    }, [fetchLists])
  );

  const handleCreate = async () => {
    if (!newName.trim() || creating) return;

    try {
      setCreating(true);
      const list = await apiFetch<ShoppingList>('/lists', {
        method: 'POST',
        body: JSON.stringify({ name: newName.trim() }),
      });
      setNewName('');
      openList(list.id);
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Não foi possível criar a lista.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = (list: ShoppingList) => {
    Alert.alert('Apagar lista', `Apagar "${list.name}" e todos os itens?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiFetch(`/lists/${list.id}`, { method: 'DELETE' });
            setLists((current) => current.filter((l) => l.id !== list.id));
          } catch (error: any) {
            Alert.alert('Erro', error.message || 'Não foi possível apagar a lista.');
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#090D16', padding: 24 }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <View>
          <Text style={{ color: '#94A3B8', fontSize: 14 }}>Olá,</Text>
          <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: 'bold' }}>{user?.name || 'Comprador'}</Text>
        </View>
        <TouchableOpacity onPress={signOut} style={{ backgroundColor: '#1E293B', padding: 10, borderRadius: 12 }}>
          <SignOut size={22} color="#EF4444" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#10B981" />
        </View>
      ) : (
        <ScrollView style={{ flex: 1 }}>
          {lists.length === 0 && (
            <View style={{ backgroundColor: '#1E293B', borderRadius: 16, padding: 24, alignItems: 'center', marginTop: 32, borderWidth: 1, borderColor: '#334155' }}>
              <ListBullets size={48} color="#64748B" weight="duotone" style={{ marginBottom: 16 }} />
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginBottom: 8 }}>Nenhuma lista ativa</Text>
              <Text style={{ color: '#94A3B8', fontSize: 14, textAlign: 'center' }}>Crie sua primeira lista inteligente de compras agora mesmo.</Text>
            </View>
          )}
          {lists.map((list) => (
            <View key={list.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', padding: 16, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#334155' }}>
              <TouchableOpacity style={{ flex: 1 }} onPress={() => openList(list.id)}>
                <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '600' }}>{list.name}</Text>
                <Text style={{ color: '#94A3B8', fontSize: 12, marginTop: 2 }}>
                  {list.items.filter((i) => i.isPurchased).length}/{list.items.length} comprados
                  {list.members.length > 1 ? ` • compartilhada com ${list.members.length - 1}` : ''}
                </Text>
              </TouchableOpacity>
              {/* Only the owner can delete a list */}
              {list.members.some((m) => m.userId === user?.id && m.role === 'OWNER') && (
                <TouchableOpacity onPress={() => handleDelete(list)} style={{ padding: 6 }} accessibilityLabel={`Apagar ${list.name}`}>
                  <Trash size={18} color="#EF4444" />
                </TouchableOpacity>
              )}
            </View>
          ))}
        </ScrollView>
      )}

      <TouchableOpacity
        onPress={() => router.push('/(app)/lists/join' as any)}
        accessibilityLabel="Entrar com código"
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, marginTop: 4 }}
      >
        <UsersThree size={18} color="#10B981" style={{ marginRight: 8 }} />
        <Text style={{ color: '#94A3B8', fontSize: 14 }}>
          Tem um código? <Text style={{ color: '#10B981', fontWeight: 'bold' }}>Entrar em uma lista</Text>
        </Text>
      </TouchableOpacity>

      {/* Nova Lista */}
      <View style={{ flexDirection: 'row', marginTop: 12 }}>
        <TextInput
          style={{ flex: 1, backgroundColor: '#1E293B', color: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#334155', paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, marginRight: 8 }}
          placeholder="Nome da nova lista..."
          placeholderTextColor="#64748B"
          value={newName}
          onChangeText={setNewName}
          onSubmitEditing={handleCreate}
        />
        <TouchableOpacity
          style={{ backgroundColor: '#10B981', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 18, borderRadius: 12 }}
          onPress={handleCreate}
          disabled={creating}
          activeOpacity={0.8}
        >
          <Plus size={22} color="#FFFFFF" weight="bold" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

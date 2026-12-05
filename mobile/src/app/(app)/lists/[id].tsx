import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { Alert } from '../../../services/alert';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { apiFetch } from '../../../services/api';
import { ListItem, ShoppingList } from '../../../types';
import { ArrowLeft, Plus, Check, Trash, Sparkle, ShoppingCart } from 'phosphor-react-native';

const UNITS = ['un', 'kg', 'g', 'L', 'ml', 'pct', 'cx'];
const CATEGORIES = ['Geral', 'Hortifrúti', 'Laticínios', 'Carnes', 'Padaria', 'Mercearia', 'Bebidas', 'Limpeza', 'Higiene'];

function Chips({ label, options, selected, onSelect }: { label: string; options: string[]; selected: string; onSelect: (value: string) => void }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={{ color: '#94A3B8', fontSize: 12, fontWeight: '600', marginBottom: 6 }}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {options.map((option) => (
          <TouchableOpacity
            key={option}
            onPress={() => onSelect(option)}
            style={{ backgroundColor: option === selected ? '#10B981' : '#1E293B', borderWidth: 1, borderColor: option === selected ? '#10B981' : '#334155', borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, marginRight: 8 }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 13 }}>{option}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

export default function ListDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [items, setItems] = useState<ListItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Estado para adicionar item manual rápido
  const [ newItemName, setNewItemName ] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState(UNITS[0]);
  const [category, setCategory] = useState(CATEGORIES[0]);

  const fetchItems = useCallback(async () => {
    try {
      const list = await apiFetch<ShoppingList>(`/lists/${id}`);
      setItems(list.items);
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Não foi possível carregar a lista.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Reloads when returning from Quick Add
  useFocusEffect(
    useCallback(() => {
      fetchItems();
    }, [fetchItems])
  );

  const setPurchased = (itemId: string, isPurchased: boolean) =>
    setItems((current) => current.map((i) => (i.id === itemId ? { ...i, isPurchased } : i)));

  const handleToggleCheck = async (itemId: string, currentStatus: boolean) => {
    // Atualização otimista na UI
    setPurchased(itemId, !currentStatus);

    try {
      await apiFetch(`/items/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isPurchased: !currentStatus }),
      });
    } catch (error) {
      // Reverte se falhar
      setPurchased(itemId, currentStatus);
    }
  };

  const handleAddItem = async () => {
    if (!newItemName.trim()) return;

    // The database stores quantity as an integer
    const amount = Number(quantity);
    if (!Number.isInteger(amount) || amount < 1) {
      Alert.alert('Erro', 'A quantidade deve ser um número inteiro maior que zero.');
      return;
    }

    try {
      const item = await apiFetch<ListItem>(`/lists/${id}/items`, {
        method: 'POST',
        body: JSON.stringify({ name: newItemName.trim(), quantity: amount, unit, category }),
      });

      setItems((current) => [...current, item]);
      setNewItemName('');
      setQuantity('1');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível adicionar o item.');
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    try {
      await apiFetch(`/items/${itemId}`, { method: 'DELETE' });
      setItems((current) => current.filter((i) => i.id !== itemId));
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível apagar o item.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#090D16', padding: 24 }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 10 }}>
        <TouchableOpacity 
          onPress={() => router.back()}
          style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', padding: 10, borderRadius: 12 }}
        >
          <ArrowLeft size={20} color="#10B981" />
        </TouchableOpacity>
        
        <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' }}>
          Itens da Lista
        </Text>

        {/* Atalho para o Quick-Add com IA */}
        <TouchableOpacity 
          onPress={() => router.push(`/(app)/lists/quick-add?listId=${id}` as any)}
          style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#10B981', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12 }}
        >
          <Sparkle size={16} color="#FFFFFF" weight="bold" style={{ marginRight: 6 }} />
          <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: 'bold' }}>IA</Text>
        </TouchableOpacity>
      </View>

      {/* Input de Adição Manual Rápida */}
      <View style={{ flexDirection: 'row', marginBottom: 10 }}>
        <TextInput
          style={{ flex: 1, minWidth: 0, backgroundColor: '#1E293B', color: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#334155', paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, marginRight: 8 }}
          placeholder="Adicionar item manualmente..."
          placeholderTextColor="#64748B"
          value={newItemName}
          onChangeText={setNewItemName}
          onSubmitEditing={handleAddItem}
        />
        <TextInput
          style={{ width: 64, backgroundColor: '#1E293B', color: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#334155', paddingVertical: 12, fontSize: 15, textAlign: 'center', marginRight: 8 }}
          accessibilityLabel="Quantidade"
          placeholder="Qtd"
          placeholderTextColor="#64748B"
          keyboardType="number-pad"
          value={quantity}
          onChangeText={setQuantity}
          selectTextOnFocus
        />
        <TouchableOpacity
          style={{ backgroundColor: '#10B981', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, borderRadius: 12 }}
          onPress={handleAddItem}
        >
          <Plus size={22} color="#FFFFFF" weight="bold" />
        </TouchableOpacity>
      </View>

      <Chips label="Unidade" options={UNITS} selected={unit} onSelect={setUnit} />
      <Chips label="Categoria" options={CATEGORIES} selected={category} onSelect={setCategory} />

      {/* Lista de Itens */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#10B981" />
        </View>
      ) : items.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ShoppingCart size={48} color="#64748B" weight="duotone" style={{ marginBottom: 12 }} />
          <Text style={{ color: '#94A3B8', fontSize: 15 }}>A sua lista está vazia.</Text>
        </View>
      ) : (
        <ScrollView style={{ flex: 1 }}>
          {items.map((item) => (
            <View 
              key={item.id} 
              style={{ 
                flexDirection: 'row', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                backgroundColor: '#1E293B', 
                padding: 14, 
                borderRadius: 12, 
                marginBottom: 10, 
                borderWidth: 1, 
                borderColor: '#334155',
                opacity: item.isPurchased ? 0.6 : 1 
              }}
            >
              <TouchableOpacity 
                style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
                onPress={() => handleToggleCheck(item.id, item.isPurchased)}
              >
                <View style={{ 
                  width: 24, 
                  height: 24, 
                  borderRadius: 6, 
                  borderWidth: 2, 
                  borderColor: item.isPurchased ? '#10B981' : '#64748B',
                  backgroundColor: item.isPurchased ? '#10B981' : 'transparent',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: 12 
                }}>
                  {item.isPurchased && <Check size={16} color="#FFFFFF" weight="bold" />}
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={{ 
                    color: '#FFFFFF', 
                    fontWeight: '600', 
                    fontSize: 16, 
                    textDecorationLine: item.isPurchased ? 'line-through' : 'none' 
                  }}>
                    {item.name}
                  </Text>
                  <Text style={{ color: '#94A3B8', fontSize: 12, marginTop: 2 }}>
                    {item.quantity} {item.unit ?? 'un'} • {item.category ?? 'Geral'}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => handleDeleteItem(item.id)} style={{ padding: 6 }}>
                <Trash size={18} color="#EF4444" />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
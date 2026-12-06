import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { Alert } from '../../../services/alert';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { apiFetch, ApiError } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import ShareModal from '../../../components/ShareModal';
import { ListItem, ListMember, ShoppingList } from '../../../types';
import { ArrowLeft, Plus, Check, Trash, Sparkle, ShoppingCart, PencilSimple, X, UsersThree } from 'phosphor-react-native';

const UNITS = ['un', 'kg', 'g', 'L', 'ml', 'pct', 'cx'];
const CATEGORIES = ['Geral', 'Hortifrúti', 'Laticínios', 'Carnes', 'Padaria', 'Mercearia', 'Bebidas', 'Limpeza', 'Higiene'];

function Chips({ label, options, selected, onSelect }: { label: string; options: string[]; selected: string; onSelect: (value: string) => void }) {
  // Keep values that came from elsewhere (e.g. AI) selectable when editing
  if (!options.includes(selected)) options = [selected, ...options];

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
  const { user } = useAuth();
  const [listName, setListName] = useState('');
  const [members, setMembers] = useState<ListMember[]>([]);
  const [invite, setInvite] = useState<ShoppingList['invite']>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Members seen on the previous load, to announce who just joined
  const knownMembers = useRef<Set<string> | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Formulário de item (adicionar ou editar)
  const [ newItemName, setNewItemName ] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState(UNITS[0]);
  const [category, setCategory] = useState(CATEGORIES[0]);

  const fetchList = useCallback(async (silent = false) => {
    try {
      const list = await apiFetch<ShoppingList>(`/lists/${id}`);
      setItems(list.items);
      setListName(list.name);
      setMembers(list.members);
      setInvite(list.invite ?? null);

      if (knownMembers.current) {
        const joined = list.members.filter((m) => !knownMembers.current!.has(m.userId));
        if (joined.length) setNotice(`${joined.map((m) => m.name).join(', ')} entrou na lista`);
      }
      knownMembers.current = new Set(list.members.map((m) => m.userId));
    } catch (error: any) {
      // Removed from the list (or it was deleted) while viewing it
      if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
        Alert.alert('Aviso', 'Você não tem mais acesso a esta lista.');
        router.replace('/(app)/lists' as any);
      } else if (!silent) {
        Alert.alert('Erro', error.message || 'Não foi possível carregar a lista.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Loads on focus (also after Quick Add) and refreshes every few seconds,
  // so the owner sees new members and other people's changes
  useFocusEffect(
    useCallback(() => {
      fetchList();
      const timer = setInterval(() => fetchList(true), 8000);
      return () => clearInterval(timer);
    }, [fetchList])
  );

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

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

  const resetForm = () => {
    setEditingId(null);
    setNewItemName('');
    setQuantity('1');
  };

  const startEdit = (item: ListItem) => {
    setEditingId(item.id);
    setNewItemName(item.name);
    setQuantity(String(item.quantity));
    setUnit(item.unit ?? UNITS[0]);
    setCategory(item.category ?? CATEGORIES[0]);
  };

  const handleSubmitItem = async () => {
    if (!newItemName.trim()) return;

    // The database stores quantity as an integer
    const amount = Number(quantity);
    if (!Number.isInteger(amount) || amount < 1) {
      Alert.alert('Erro', 'A quantidade deve ser um número inteiro maior que zero.');
      return;
    }

    const body = JSON.stringify({ name: newItemName.trim(), quantity: amount, unit, category });

    try {
      if (editingId) {
        const updated = await apiFetch<ListItem>(`/items/${editingId}`, { method: 'PATCH', body });
        setItems((current) => current.map((i) => (i.id === editingId ? updated : i)));
      } else {
        const item = await apiFetch<ListItem>(`/lists/${id}/items`, { method: 'POST', body });
        setItems((current) => [...current, item]);
      }
      resetForm();
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Não foi possível salvar o item.');
    }
  };

  const handleRename = async () => {
    const name = nameDraft.trim();
    setRenaming(false);
    if (!name || name === listName) return;

    try {
      const list = await apiFetch<ShoppingList>(`/lists/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) });
      setListName(list.name);
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Não foi possível renomear a lista.');
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    try {
      await apiFetch(`/items/${itemId}`, { method: 'DELETE' });
      setItems((current) => current.filter((i) => i.id !== itemId));
      if (editingId === itemId) resetForm();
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
        
        <View style={{ flex: 1, marginHorizontal: 12, alignItems: 'center' }}>
          {renaming ? (
            <TextInput
              style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', textAlign: 'center', borderBottomWidth: 1, borderBottomColor: '#10B981', minWidth: 120, paddingVertical: 2 }}
              accessibilityLabel="Nome da lista"
              value={nameDraft}
              onChangeText={setNameDraft}
              onSubmitEditing={handleRename}
              onBlur={() => setRenaming(false)}
              autoFocus
              selectTextOnFocus
            />
          ) : (
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center' }}
              onPress={() => {
                setNameDraft(listName);
                setRenaming(true);
              }}
            >
              <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', flexShrink: 1 }}>
                {listName || 'Itens da Lista'}
              </Text>
              <PencilSimple size={16} color="#64748B" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          )}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity
            onPress={() => setShareOpen(true)}
            accessibilityLabel="Compartilhar lista"
            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, marginRight: 8 }}
          >
            <UsersThree size={18} color="#10B981" weight="bold" />
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: 'bold', marginLeft: 4 }}>{members.length}</Text>
          </TouchableOpacity>

          {/* Atalho para o Quick-Add com IA */}
          <TouchableOpacity 
            onPress={() => router.push(`/(app)/lists/quick-add?listId=${id}` as any)}
            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#10B981', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12 }}
          >
            <Sparkle size={16} color="#FFFFFF" weight="bold" style={{ marginRight: 6 }} />
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: 'bold' }}>IA</Text>
          </TouchableOpacity>
        </View>
      </View>

      {notice && (
        <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#064E3B', borderColor: '#10B981', borderWidth: 1, padding: 12, borderRadius: 12, marginBottom: 12 }}>
          <UsersThree size={18} color="#10B981" weight="fill" style={{ marginRight: 8 }} />
          <Text style={{ color: '#D1FAE5', fontSize: 14, flex: 1 }}>{notice}</Text>
        </View>
      )}

      {/* Input de Adição Manual Rápida */}
      <View style={{ flexDirection: 'row', marginBottom: 10 }}>
        <TextInput
          style={{ flex: 1, minWidth: 0, backgroundColor: '#1E293B', color: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#334155', paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, marginRight: 8 }}
          placeholder={editingId ? 'Editando item...' : 'Adicionar item manualmente...'}
          placeholderTextColor="#64748B"
          value={newItemName}
          onChangeText={setNewItemName}
          onSubmitEditing={handleSubmitItem}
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
        {editingId && (
          <TouchableOpacity
            style={{ backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#334155', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, borderRadius: 12, marginRight: 8 }}
            onPress={resetForm}
            accessibilityLabel="Cancelar edição"
          >
            <X size={20} color="#94A3B8" weight="bold" />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={{ backgroundColor: '#10B981', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, borderRadius: 12 }}
          onPress={handleSubmitItem}
          accessibilityLabel={editingId ? 'Salvar item' : 'Adicionar item'}
        >
          {editingId ? <Check size={22} color="#FFFFFF" weight="bold" /> : <Plus size={22} color="#FFFFFF" weight="bold" />}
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

              <TouchableOpacity onPress={() => startEdit(item)} style={{ padding: 6 }} accessibilityLabel={`Editar ${item.name}`}>
                <PencilSimple size={18} color="#94A3B8" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDeleteItem(item.id)} style={{ padding: 6 }} accessibilityLabel={`Apagar ${item.name}`}>
                <Trash size={18} color="#EF4444" />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}

      <ShareModal
        visible={shareOpen}
        list={{ id: String(id), name: listName, members, invite }}
        myId={user?.id}
        onClose={() => setShareOpen(false)}
        onChanged={() => fetchList(true)}
        onLeft={() => {
          setShareOpen(false);
          router.replace('/(app)/lists' as any);
        }}
      />
    </View>
  );
}
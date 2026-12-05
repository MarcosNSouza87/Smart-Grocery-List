import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { Alert } from '../../../services/alert';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { apiFetch } from '../../../services/api';
import { Sparkle, ArrowLeft, CheckCircle, Plus } from 'phosphor-react-native';

export default function QuickAddScreen() {
  const { listId } = useLocalSearchParams();
  const router = useRouter();
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [parsedItems, setParsedItems] = useState<any[]>([]);

  const handleProcessQuickAdd = async () => {
    if (!prompt.trim()) {
      Alert.alert('Atenção', 'Digite ou cole o texto com os itens que deseja adicionar.');
      return;
    }

    try {
      setLoading(true);
      // TODO: endpoint ainda não existe no backend
      const response = await apiFetch<{ items: any[] }>(`/lists/${listId}/quick-add`, {
        method: 'POST',
        body: JSON.stringify({ text: prompt }),
      });

      setParsedItems(response.items || []);
      Alert.alert('Sucesso!', 'Itens identificados e categorizados pela IA.');
    } catch (error: any) {
      setParsedItems([]);
      Alert.alert('Erro', error.message || 'Não foi possível processar o texto.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAddAll = async () => {
    try {
      setLoading(true);
      // Aqui enviamos os itens validados para o backend salvar na lista
      for (const item of parsedItems) {
        await apiFetch(`/lists/${listId}/items`, {
          method: 'POST',
          body: JSON.stringify(item),
        });
      }

      Alert.alert('Pronto!', 'Itens adicionados à sua lista de compras.');
      router.back();
    } catch (error: any) {
      Alert.alert('Erro', 'Não foi possível salvar os itens na lista.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#090D16', padding: 24 }}>
      {/* Header com Voltar */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24, marginTop: 10 }}>
        <TouchableOpacity 
          onPress={() => router.back()}
          style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', padding: 10, borderRadius: 12 }}
        >
          <ArrowLeft size={20} color="#10B981" />
        </TouchableOpacity>
        <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginLeft: 16 }}>
          Quick-Add com IA
        </Text>
      </View>

      {/* Descrição do Recurso */}
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', padding: 16, borderRadius: 12, marginBottom: 20, borderWidth: 1, borderColor: '#334155' }}>
        <Sparkle size={24} color="#10B981" weight="fill" style={{ marginRight: 12 }} />
        <Text style={{ color: '#94A3B8', fontSize: 14, flex: 1 }}>
          Escreva livremente (ex: "preciso de 2 litros de leite, 1 pão e 6 maçãs") e a IA separa e categoriza tudo para si.
        </Text>
      </View>

      {/* Caixa de Texto Natural */}
      <TextInput
        style={{ backgroundColor: '#1E293B', color: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#334155', padding: 16, height: 120, textAlignVertical: 'top', fontSize: 16, marginBottom: 16 }}
        placeholder="O que vais comprar hoje?"
        placeholderTextColor="#64748B"
        multiline
        value={prompt}
        onChangeText={setPrompt}
      />

      {/* Botão Processar */}
      <TouchableOpacity
        style={{ backgroundColor: '#10B981', paddingVertical: 14, borderRadius: 12, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', marginBottom: 24 }}
        onPress={handleProcessQuickAdd}
        disabled={loading}
        activeOpacity={0.8}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Sparkle size={18} color="#FFFFFF" weight="bold" style={{ marginRight: 8 }} />
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' }}>Processar com IA</Text>
          </>
        )}
      </TouchableOpacity>

      {/* Lista de Itens Identificados */}
      {parsedItems.length > 0 && (
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', marginBottom: 12 }}>
            Itens Identificados ({parsedItems.length})
          </Text>
          <ScrollView style={{ flex: 1, marginBottom: 16 }}>
            {parsedItems.map((item, index) => (
              <View key={index} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1E293B', padding: 12, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: '#334155' }}>
                <View>
                  <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 15 }}>{item.name}</Text>
                  <Text style={{ color: '#94A3B8', fontSize: 12, marginTop: 2 }}>Categoria: {item.category}</Text>
                </View>
                <View style={{ backgroundColor: '#090D16', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 }}>
                  <Text style={{ color: '#10B981', fontWeight: 'bold', fontSize: 14 }}>{item.quantity} {item.unit}</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Confirmar e Adicionar */}
          <TouchableOpacity
            style={{ backgroundColor: '#2563EB', paddingVertical: 16, borderRadius: 12, justifyContent: 'center', alignItems: 'center', flexDirection: 'row' }}
            onPress={handleConfirmAddAll}
            disabled={loading}
            activeOpacity={0.8}
          >
            <CheckCircle size={20} color="#FFFFFF" weight="bold" style={{ marginRight: 8 }} />
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' }}>Adicionar Tudo à Lista</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
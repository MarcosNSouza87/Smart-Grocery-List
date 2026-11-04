import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { SignOut, Plus, ListBullets } from 'phosphor-react-native';

export default function ListsScreen() {
  const { user, signOut } = useAuth();

  return (
    <View style={{ flex: 1, backgroundColor: '#090D16', padding: 24, justifyContent: 'space-between' }}>
      {/* Header */}
      <View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <View>
            <Text style={{ color: '#94A3B8', fontSize: 14 }}>Olá,</Text>
            <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: 'bold' }}>{user?.name || 'Comprador'}</Text>
          </View>
          <TouchableOpacity onPress={signOut} style={{ backgroundColor: '#1E293B', padding: 10, borderRadius: 12 }}>
            <SignOut size={22} color="#EF4444" />
          </TouchableOpacity>
        </View>

        {/* Card vazio simulando listas */}
        <View style={{ backgroundColor: '#1E293B', borderRadius: 16, padding: 24, alignItems: 'center', marginTop: 32, borderWidth: 1, borderColor: '#334155' }}>
          <ListBullets size={48} color="#64748B" weight="duotone" style={{ marginBottom: 16 }} />
          <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginBottom: 8 }}>Nenhuma lista ativa</Text>
          <Text style={{ color: '#94A3B8', fontSize: 14, textAlign: 'center' }}>Crie sua primeira lista inteligente de compras agora mesmo.</Text>
        </View>
      </View>

      {/* Botão Nova Lista */}
      <TouchableOpacity 
        style={{ backgroundColor: '#10B981', paddingVertical: 16, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}
        activeOpacity={0.8}
      >
        <Plus size={20} color="#FFFFFF" weight="bold" style={{ marginRight: 8 }} />
        <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' }}>Nova Lista de Compras</Text>
      </TouchableOpacity>
    </View>
  );
}
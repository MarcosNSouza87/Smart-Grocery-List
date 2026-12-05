import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Alert } from '../../services/alert';
import { useAuth } from '../../context/AuthContext';
import { User, Envelope, SignOut, ShieldCheck, ArrowLeft } from 'phosphor-react-native';
import { useRouter } from 'expo-router';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();

  const handleSignOutConfirm = () => {
    Alert.alert(
      'Terminar Sessão',
      'Tem a certeza de que deseja sair da sua conta?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Sair', 
          style: 'destructive', 
          onPress: async () => {
            await signOut();
          } 
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#090D16', padding: 24, justifyContent: 'space-between' }}>
      <View>
        {/* Header com Voltar */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 32, marginTop: 10 }}>
          <TouchableOpacity 
            onPress={() => router.back()}
            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', padding: 10, borderRadius: 12 }}
          >
            <ArrowLeft size={20} color="#10B981" />
          </TouchableOpacity>
          <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginLeft: 16 }}>
            Perfil do Utilizador
          </Text>
        </View>

        {/* Avatar / Ícone de Perfil */}
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: '#1E293B', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#10B981', marginBottom: 16 }}>
            <User size={40} color="#10B981" weight="duotone" />
          </View>
          <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: 'bold' }}>{user?.name || 'Utilizador'}</Text>
          <Text style={{ color: '#94A3B8', fontSize: 14, marginTop: 4 }}>Membro Smart Grocery List</Text>
        </View>

        {/* Cartão de Informações */}
        <View style={{ backgroundColor: '#1E293B', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#334155' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
            <Envelope size={22} color="#10B981" style={{ marginRight: 16 }} />
            <View>
              <Text style={{ color: '#94A3B8', fontSize: 12 }}>E-mail registado</Text>
              <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '600', marginTop: 2 }}>{user?.email || 'N/D'}</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <ShieldCheck size={22} color="#10B981" style={{ marginRight: 16 }} />
            <View>
              <Text style={{ color: '#94A3B8', fontSize: 12 }}>Estado da Conta</Text>
              <Text style={{ color: '#10B981', fontSize: 15, fontWeight: '600', marginTop: 2 }}>Autenticado via JWT</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Botão de Terminar Sessão */}
      <TouchableOpacity
        style={{ backgroundColor: '#EF4444', paddingVertical: 16, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 20 }}
        onPress={handleSignOutConfirm}
        activeOpacity={0.8}
      >
        <SignOut size={20} color="#FFFFFF" weight="bold" style={{ marginRight: 8 }} />
        <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' }}>Terminar Sessão</Text>
      </TouchableOpacity>
    </View>
  );
}
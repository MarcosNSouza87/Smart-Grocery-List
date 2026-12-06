import React, { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { ShareNetwork, ArrowsClockwise, UserMinus, Crown, SignOut, X } from 'phosphor-react-native';
import { Alert } from '../services/alert';
import { apiFetch } from '../services/api';
import { shareInviteCode } from '../services/share';
import { ShoppingList } from '../types';

interface Props {
  visible: boolean;
  list: Pick<ShoppingList, 'id' | 'name' | 'members' | 'invite'>;
  myId?: string;
  onClose: () => void;
  /** Reload the list after changing something */
  onChanged: () => void;
  /** The current user left the list */
  onLeft: () => void;
}

export default function ShareModal({ visible, list, myId, onClose, onChanged, onLeft }: Props) {
  const [busy, setBusy] = useState(false);
  const isOwner = list.members.some((m) => m.userId === myId && m.role === 'OWNER');

  const run = async (action: () => Promise<void>, failure: string) => {
    try {
      setBusy(true);
      await action();
    } catch (error: any) {
      Alert.alert('Erro', error.message || failure);
    } finally {
      setBusy(false);
    }
  };

  const generateCode = () =>
    run(async () => {
      await apiFetch(`/lists/${list.id}/invite`, { method: 'POST' });
      onChanged();
    }, 'Não foi possível gerar o código.');

  const removeMember = (userId: string, name: string) =>
    Alert.alert('Remover membro', `Remover ${name} da lista?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () =>
          run(async () => {
            await apiFetch(`/lists/${list.id}/members/${userId}`, { method: 'DELETE' });
            onChanged();
          }, 'Não foi possível remover o membro.'),
      },
    ]);

  const leave = () =>
    Alert.alert('Sair da lista', `Sair de "${list.name}"? Você perde o acesso a ela.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () =>
          run(async () => {
            await apiFetch(`/lists/${list.id}/members/me`, { method: 'DELETE' });
            onLeft();
          }, 'Não foi possível sair da lista.'),
      },
    ]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' }}>
        <View style={{ backgroundColor: '#090D16', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '85%', borderWidth: 1, borderColor: '#1E293B' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' }}>Compartilhar lista</Text>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Fechar">
              <X size={22} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          <ScrollView>
            {isOwner && (
              <View style={{ backgroundColor: '#1E293B', borderRadius: 16, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: '#334155', alignItems: 'center' }}>
                {list.invite ? (
                  <>
                    <Text style={{ color: '#94A3B8', fontSize: 12 }}>Código de convite</Text>
                    <Text accessibilityLabel="Código de convite" selectable style={{ color: '#10B981', fontSize: 34, fontWeight: 'bold', letterSpacing: 6, marginVertical: 8 }}>
                      {list.invite.code}
                    </Text>
                    <Text style={{ color: '#64748B', fontSize: 12, marginBottom: 16 }}>
                      Válido até {new Date(list.invite.expiresAt).toLocaleDateString('pt-BR')}
                    </Text>
                    <View style={{ flexDirection: 'row' }}>
                      <TouchableOpacity
                        onPress={() => shareInviteCode(list.invite!.code, list.name)}
                        style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#10B981', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, marginRight: 8 }}
                      >
                        <ShareNetwork size={18} color="#FFFFFF" weight="bold" style={{ marginRight: 8 }} />
                        <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>Compartilhar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={generateCode}
                        disabled={busy}
                        accessibilityLabel="Gerar novo código"
                        style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#090D16', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: '#334155' }}
                      >
                        <ArrowsClockwise size={18} color="#94A3B8" style={{ marginRight: 6 }} />
                        <Text style={{ color: '#94A3B8' }}>Novo código</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={{ color: '#64748B', fontSize: 11, marginTop: 12, textAlign: 'center' }}>
                      Gerar um novo código invalida o anterior.
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={{ color: '#94A3B8', fontSize: 14, textAlign: 'center', marginBottom: 12 }}>
                      Gere um código curto e envie para quem vai dividir esta lista com você.
                    </Text>
                    <TouchableOpacity
                      onPress={generateCode}
                      disabled={busy}
                      accessibilityLabel="Gerar código"
                      style={{ backgroundColor: '#10B981', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12 }}
                    >
                      {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>Gerar código</Text>}
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}

            <Text style={{ color: '#94A3B8', fontSize: 12, fontWeight: '600', marginBottom: 8 }}>
              MEMBROS ({list.members.length})
            </Text>
            {list.members.map((member) => (
              <View key={member.userId} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', padding: 12, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#334155' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 15 }}>
                    {member.name}
                    {member.userId === myId ? ' (você)' : ''}
                  </Text>
                </View>
                {member.role === 'OWNER' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Crown size={16} color="#F59E0B" weight="fill" style={{ marginRight: 4 }} />
                    <Text style={{ color: '#F59E0B', fontSize: 12 }}>Dono</Text>
                  </View>
                ) : (
                  isOwner && (
                    <TouchableOpacity onPress={() => removeMember(member.userId, member.name)} disabled={busy} accessibilityLabel={`Remover ${member.name}`} style={{ padding: 4 }}>
                      <UserMinus size={20} color="#EF4444" />
                    </TouchableOpacity>
                  )
                )}
              </View>
            ))}

            {!isOwner && (
              <TouchableOpacity
                onPress={leave}
                disabled={busy}
                accessibilityLabel="Sair da lista"
                style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: '#EF4444', paddingVertical: 14, borderRadius: 12, marginTop: 16 }}
              >
                <SignOut size={18} color="#FFFFFF" weight="bold" style={{ marginRight: 8 }} />
                <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>Sair da lista</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

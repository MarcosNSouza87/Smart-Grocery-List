import React from 'react';
import { View, ActivityIndicator } from 'react-native';

// Splash while AuthContext restores the session and redirects
export default function IndexScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: '#090D16', justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color="#10B981" />
    </View>
  );
}

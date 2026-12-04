import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './theme';

export default function MapPreview({ items = [], selected, center, fill, onOpen }) {
  const pins = selected ? [selected] : items;
  return <View style={[styles.frame, fill && { flex: 1 }]}>
    <Ionicons name="map-outline" size={34} color={colors.blue} />
    <Text style={styles.label}>Mission locations</Text>
    {center && <Text style={styles.pin}>My location: {center.latitude.toFixed(4)}, {center.longitude.toFixed(4)}</Text>}
    {!pins.length && !center && <Text style={styles.pin}>No location set</Text>}
    {pins.map((pin, index) => <Pressable key={pin.id ?? index} onPress={() => {
      if (onOpen && pin.id != null) onOpen(pin.id);
      else Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + pin.latitude + ',' + pin.longitude);
    }}>
      <Text style={styles.pin}>{pin.title || (pin.latitude.toFixed(4) + ', ' + pin.longitude.toFixed(4))}</Text>
    </Pressable>)}
  </View>;
}
const styles = StyleSheet.create({
  frame: { minHeight: 250, borderRadius: 16, backgroundColor: '#e8f3e9', alignItems: 'center', justifyContent: 'center', padding: 20, gap: 12 },
  label: { fontSize: 16, fontWeight: '800', color: colors.navy },
  pin: { color: colors.blueDark, fontSize: 14 },
});

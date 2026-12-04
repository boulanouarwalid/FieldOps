import React from 'react';
import MapView, { Marker } from 'react-native-maps';
import { StyleSheet, View } from 'react-native';

export default function MapPreview({ items = [], selected, center, onSelect, fill, onOpen }) {
  const first = center || selected || items[0];
  return <View style={[styles.frame, fill && styles.fill]}>
    <MapView style={StyleSheet.absoluteFill} key={first ? first.latitude + ':' + first.longitude : 'world'}
      initialRegion={{ latitude: first?.latitude ?? 20, longitude: first?.longitude ?? 0,
        latitudeDelta: first ? 0.09 : 145, longitudeDelta: first ? 0.07 : 150 }}
      showsUserLocation={!!center}
      showsMyLocationButton={false}
      onPress={onSelect ? (event) => onSelect(event.nativeEvent.coordinate) : undefined}>
      {items.map((item) => <Marker key={item.id} coordinate={item}
        title={item.title} onCalloutPress={onOpen ? () => onOpen(item.id) : undefined} />)}
      {selected && <Marker coordinate={selected} />}
    </MapView>
  </View>;
}

const styles = StyleSheet.create({
  frame: { minHeight: 250, borderRadius: 16, overflow: 'hidden', backgroundColor: '#e6efe8' },
  fill: { flex: 1, minHeight: 320 },
});

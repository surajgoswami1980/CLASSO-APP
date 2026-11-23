import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, layout } from '../theme';

// Lightweight dropdown: a tap target that opens a modal list.
// options: [{ label, value }]
export default function Picker({ label, value, onChange, options = [], placeholder = 'Select', style }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => String(o.value) === String(value));

  return (
    <View style={[{ flex: 1 }, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={label ? `${label}, ${selected ? selected.label : placeholder}` : (selected ? selected.label : placeholder)}
        accessibilityState={{ expanded: open }}
        style={styles.field}
        onPress={() => setOpen(true)}
        activeOpacity={0.78}
      >
        <Text style={[styles.fieldText, !selected && { color: colors.textLight }]} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{label || placeholder}</Text>
            <FlatList
              data={options}
              keyExtractor={(item) => String(item.value)}
              style={{ maxHeight: 320 }}
              renderItem={({ item }) => {
                const active = String(item.value) === String(value);
                return (
                  <TouchableOpacity
                    style={styles.option}
                    onPress={() => { onChange(item.value); setOpen(false); }}
                  >
                    <Text style={[styles.optionText, active && { color: colors.primary, fontWeight: '700' }]}>{item.label}</Text>
                    {active ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : null}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={<Text style={styles.empty}>No options</Text>}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, lineHeight: 17, fontWeight: '700', color: colors.textMuted, marginBottom: 6 },
  field: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
  },
  fieldText: { fontSize: 14, color: colors.text, flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(6,29,64,0.56)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 18, ...shadows.raised },
  sheetTitle: { fontSize: 17, lineHeight: 22, fontWeight: '800', color: colors.navy, marginBottom: 10 },
  option: { minHeight: layout.minTouchTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  optionText: { fontSize: 14, color: colors.text },
  empty: { fontSize: 13, color: colors.textLight, textAlign: 'center', paddingVertical: 16 },
});

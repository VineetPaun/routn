import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TextInput, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';

interface SetEditModalProps {
  visible: boolean;
  initialRpe: number | null;
  initialNotes: string | null;
  onSave: (rpe: number | null, notes: string | null) => void;
  onClose: () => void;
}

export function SetEditModal({
  visible,
  initialRpe,
  initialNotes,
  onSave,
  onClose,
}: SetEditModalProps) {
  const [rpe, setRpe] = useState(initialRpe?.toString() ?? '');
  const [notes, setNotes] = useState(initialNotes ?? '');

  useEffect(() => {
    if (visible) {
      setRpe(initialRpe?.toString() ?? '');
      setNotes(initialNotes ?? '');
    }
  }, [visible, initialRpe, initialNotes]);

  const handleSave = () => {
    const parsed = rpe.trim().length > 0 ? parseFloat(rpe) : null;
    const normalizedRpe = parsed !== null && !Number.isNaN(parsed) ? parsed : null;
    onSave(normalizedRpe, notes.trim() ? notes.trim() : null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Edit Set</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={colors.text.secondary} />
            </Pressable>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>RPE (Optional)</Text>
            <TextInput
              style={styles.input}
              value={rpe}
              onChangeText={setRpe}
              placeholder="e.g., 7.5"
              placeholderTextColor={colors.text.muted}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Notes (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Set notes..."
              placeholderTextColor={colors.text.muted}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          <Button title="Save" onPress={handleSave} size="lg" fullWidth />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    backgroundColor: colors.bg.secondary,
    padding: spacing.lg,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sheetTitle: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text.primary,
  },
  field: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.bg.tertiary,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    fontSize: fontSize.base,
  },
  textArea: {
    minHeight: 80,
    paddingTop: spacing.md,
  },
});

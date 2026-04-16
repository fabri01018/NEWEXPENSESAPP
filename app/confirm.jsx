import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { clearDraftReceipt, getDraftReceipt } from '@/lib/draft-receipt';
import { saveReceipt } from '@/lib/database';
import { formatEuro } from '@/lib/currency';

function makeEditableItems(items = []) {
  return items.map((item, idx) => ({
    id: item.id || `${Date.now()}-${idx}`,
    name: item.name || '',
    priceText: Number(item.price ?? 0).toFixed(2),
  }));
}

export default function ConfirmReceiptScreen() {
  const [date, setDate] = useState('');
  const [imageUri, setImageUri] = useState('');
  const [items, setItems] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const draft = getDraftReceipt();
    if (!draft) {
      Alert.alert('No receipt found', 'Please scan a receipt first.');
      router.replace('/scan');
      return;
    }

    setDate(draft.date);
    setImageUri(draft.imageUri);
    setItems(makeEditableItems(draft.items));
  }, []);

  const parsedItems = useMemo(() => {
    return items
      .map((item) => ({
        name: item.name.trim(),
        price: Number.parseFloat(item.priceText.replace(',', '.')) || 0,
      }))
      .filter((item) => item.name.length > 0);
  }, [items]);

  const total = useMemo(() => parsedItems.reduce((sum, item) => sum + item.price, 0), [parsedItems]);

  function updateItem(id, key, value) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, [key]: value } : item)));
  }

  function removeItem(id) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  function addItem() {
    setItems((current) => [
      ...current,
      {
        id: `${Date.now()}-${current.length + 1}`,
        name: '',
        priceText: '0.00',
      },
    ]);
  }

  async function onSaveReceipt() {
    try {
      if (parsedItems.length === 0) {
        Alert.alert('Add at least one item', 'A receipt must contain one or more items.');
        return;
      }

      setIsSaving(true);
      const receiptId = await saveReceipt({
        date,
        total,
        items: parsedItems,
      });

      clearDraftReceipt();
      router.replace(`/receipt/${receiptId}`);
    } catch (error) {
      Alert.alert('Save failed', error.message || 'Could not save the receipt.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Receipt - {date}</Text>

      {imageUri ? <Image source={{ uri: imageUri }} style={styles.preview} contentFit="cover" /> : null}

      <View style={styles.list}>
        {items.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <TextInput
              style={[styles.input, styles.nameInput]}
              value={item.name}
              onChangeText={(value) => updateItem(item.id, 'name', value)}
              placeholder="Item name"
            />
            <TextInput
              style={[styles.input, styles.priceInput]}
              value={item.priceText}
              onChangeText={(value) => updateItem(item.id, 'priceText', value)}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />
            <Pressable style={styles.deleteButton} onPress={() => removeItem(item.id)}>
              <Text style={styles.deleteButtonText}>Delete</Text>
            </Pressable>
          </View>
        ))}
      </View>

      <Pressable style={styles.addButton} onPress={addItem}>
        <Text style={styles.addButtonText}>Add Missing Item</Text>
      </Pressable>

      <Text style={styles.total}>Total: {formatEuro(total)}</Text>

      <Pressable style={styles.saveButton} onPress={onSaveReceipt} disabled={isSaving}>
        <Text style={styles.saveButtonText}>{isSaving ? 'Saving...' : 'Save Receipt'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0e1116',
    marginBottom: 12,
  },
  preview: {
    height: 180,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: '#dce2ea',
  },
  list: {
    gap: 10,
  },
  itemRow: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#d8dee6',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d8dee6',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 14,
    color: '#1b2430',
    backgroundColor: '#fff',
  },
  nameInput: {
    marginBottom: 8,
  },
  priceInput: {
    marginBottom: 8,
  },
  deleteButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#fee2e2',
  },
  deleteButtonText: {
    color: '#b91c1c',
    fontWeight: '600',
    fontSize: 13,
  },
  addButton: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#eff6ff',
  },
  addButtonText: {
    color: '#1d4ed8',
    fontWeight: '600',
  },
  total: {
    marginTop: 16,
    fontSize: 22,
    fontWeight: '700',
    color: '#0f5132',
  },
  saveButton: {
    marginTop: 16,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

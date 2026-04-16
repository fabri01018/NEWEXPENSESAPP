import { useFocusEffect } from '@react-navigation/native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatEuro } from '@/lib/currency';
import { getReceiptById } from '@/lib/database';

export default function ReceiptDetailsScreen() {
  const params = useLocalSearchParams();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);

  const receiptId = useMemo(() => Number(params.id), [params.id]);

  const loadReceipt = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getReceiptById(receiptId);
      setReceipt(data);
    } catch (error) {
      console.error('Failed to load receipt:', error);
    } finally {
      setLoading(false);
    }
  }, [receiptId]);

  useFocusEffect(
    useCallback(() => {
      if (Number.isFinite(receiptId) && receiptId > 0) {
        loadReceipt();
      } else {
        setLoading(false);
      }
    }, [loadReceipt, receiptId])
  );

  const openEditScreen = useCallback(() => {
    if (!receipt?.id) {
      return;
    }
    router.push(`/receipt/${receipt.id}/edit`);
  }, [receipt?.id]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!receipt) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>Receipt not found.</Text>
      </View>
    );
  }

  const formattedDate = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(receipt.date));

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{formattedDate}</Text>
        <Pressable style={styles.editButton} onPress={openEditScreen}>
          <Text style={styles.editButtonText}>Edit</Text>
        </Pressable>
      </View>

      <FlatList
        data={receipt.items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowName}>{item.name}</Text>
            <Text style={styles.rowPrice}>{formatEuro(Number(item.price))}</Text>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListFooterComponent={<Text style={styles.total}>Total: {formatEuro(Number(receipt.total))}</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
    padding: 16,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f7fa',
  },
  emptyText: {
    color: '#546170',
    fontSize: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0e1116',
  },
  headerRow: {
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  editButton: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#2563eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  editButtonText: {
    color: '#1d4ed8',
    fontWeight: '600',
    fontSize: 14,
  },
  row: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowName: {
    flex: 1,
    marginRight: 12,
    color: '#1b2430',
    fontSize: 15,
  },
  rowPrice: {
    color: '#0f5132',
    fontWeight: '600',
    fontSize: 15,
  },
  separator: {
    height: 8,
  },
  total: {
    marginTop: 18,
    fontSize: 22,
    fontWeight: '700',
    color: '#0f5132',
    textAlign: 'right',
  },
});

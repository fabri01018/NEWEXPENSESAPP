import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatEuro } from '@/lib/currency';
import { getReceipts } from '@/lib/database';

function ReceiptRow({ item }) {
  const formattedDate = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(item.date));

  return (
    <Pressable style={styles.row} onPress={() => router.push(`/receipt/${item.id}`)}>
      <Text style={styles.rowDate}>{formattedDate}</Text>
      <Text style={styles.rowTotal}>{formatEuro(Number(item.total))}</Text>
    </Pressable>
  );
}

export default function HistoryScreen() {
  const [receipts, setReceipts] = useState([]);

  const loadReceipts = useCallback(async () => {
    try {
      const rows = await getReceipts();
      setReceipts(rows);
    } catch (error) {
      console.error('Failed to load receipts:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadReceipts();
    }, [loadReceipts])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Receipt History</Text>
      <FlatList
        data={receipts}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <ReceiptRow item={item} />}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={<Text style={styles.empty}>No receipts yet. Start by scanning one.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
    padding: 20,
    paddingTop: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0e1116',
    marginBottom: 18,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 16,
  },
  rowDate: {
    fontSize: 16,
    color: '#1b2430',
    fontWeight: '500',
  },
  rowTotal: {
    fontSize: 16,
    color: '#0f5132',
    fontWeight: '600',
  },
  separator: {
    height: 10,
  },
  empty: {
    marginTop: 24,
    color: '#546170',
    textAlign: 'center',
    fontSize: 15,
  },
});

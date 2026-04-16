import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { formatEuro } from '@/lib/currency';
import { getMonthSummary, getOpenAiApiKey, setOpenAiApiKey } from '@/lib/database';

export default function HomeScreen() {
  const [summary, setSummary] = useState({ totalSpent: 0, receiptsScanned: 0 });
  const [isApiKeyModalVisible, setIsApiKeyModalVisible] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [hasApiKey, setHasApiKey] = useState(false);

  const currentMonthLabel = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  }, []);

  const loadSummary = useCallback(async () => {
    try {
      const monthSummary = await getMonthSummary();
      setSummary(monthSummary);
    } catch (error) {
      console.error('Failed to load monthly summary:', error);
    }
  }, []);

  const loadApiKeyState = useCallback(async () => {
    try {
      const savedKey = await getOpenAiApiKey();
      setHasApiKey(savedKey.trim().length > 0);
    } catch (error) {
      console.error('Failed to load API key state:', error);
    }
  }, []);

  async function onOpenApiKeyModal() {
    try {
      const savedKey = await getOpenAiApiKey();
      setApiKeyInput(savedKey);
    } catch (error) {
      console.error('Failed to preload API key:', error);
      setApiKeyInput('');
    } finally {
      setIsApiKeyModalVisible(true);
    }
  }

  async function onSaveApiKeyPress() {
    try {
      const normalizedApiKey = apiKeyInput.trim();

      await setOpenAiApiKey(normalizedApiKey);
      setHasApiKey(normalizedApiKey.length > 0);
      setIsApiKeyModalVisible(false);
      Alert.alert('Saved', 'AI API key updated.');
    } catch (error) {
      Alert.alert('Save failed', error.message || 'Could not save API key.');
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadSummary();
      loadApiKeyState();
    }, [loadSummary, loadApiKeyState])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.month}>{currentMonthLabel}</Text>
      <Text style={styles.mainValue}>{formatEuro(summary.totalSpent)}</Text>
      <Text style={styles.caption}>Total spent on groceries</Text>
      <Text style={styles.meta}>Receipts scanned: {summary.receiptsScanned}</Text>

      <Pressable style={styles.primaryButton} onPress={() => router.push('/scan')}>
        <Text style={styles.primaryButtonText}>Scan Receipt</Text>
      </Pressable>

      <Pressable style={styles.secondaryButton} onPress={() => router.push('/history')}>
        <Text style={styles.secondaryButtonText}>View Receipts</Text>
      </Pressable>

      <Pressable style={styles.secondaryButton} onPress={onOpenApiKeyModal}>
        <Text style={styles.secondaryButtonText}>Insert your AI API key</Text>
      </Pressable>

      <Text style={styles.apiKeyStatus}>{hasApiKey ? 'API key saved' : 'API key not set'}</Text>

      <Modal
        animationType="slide"
        transparent
        visible={isApiKeyModalVisible}
        onRequestClose={() => setIsApiKeyModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Insert your AI API key</Text>
            <TextInput
              style={styles.modalInput}
              value={apiKeyInput}
              onChangeText={setApiKeyInput}
              placeholder="sk-proj-... or sk-ant-..."
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.modalActions}>
              <Pressable style={[styles.modalButton, styles.modalCancel]} onPress={() => setIsApiKeyModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.modalButton, styles.modalSave]} onPress={onSaveApiKeyPress}>
                <Text style={styles.modalSaveText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
    padding: 24,
    paddingTop: 48,
  },
  month: {
    fontSize: 18,
    color: '#546170',
  },
  mainValue: {
    fontSize: 44,
    fontWeight: '700',
    color: '#0e1116',
    marginTop: 12,
  },
  caption: {
    fontSize: 16,
    color: '#546170',
    marginTop: 6,
  },
  meta: {
    marginTop: 20,
    fontSize: 16,
    color: '#1b2430',
    marginBottom: 26,
  },
  primaryButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    marginTop: 12,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d8dee6',
  },
  secondaryButtonText: {
    color: '#1b2430',
    fontSize: 16,
    fontWeight: '600',
  },
  apiKeyStatus: {
    marginTop: 12,
    color: '#546170',
    fontSize: 14,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0e1116',
    marginBottom: 10,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#d8dee6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1b2430',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
  },
  modalButton: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  modalCancel: {
    backgroundColor: '#f1f5f9',
  },
  modalSave: {
    backgroundColor: '#2563eb',
  },
  modalCancelText: {
    color: '#1b2430',
    fontWeight: '600',
  },
  modalSaveText: {
    color: '#fff',
    fontWeight: '600',
  },
});

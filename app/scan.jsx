import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { extractReceiptData } from '@/lib/receipt-ai';
import { setDraftReceipt } from '@/lib/draft-receipt';

export default function ScanReceiptScreen() {
  const [isProcessing, setIsProcessing] = useState(false);

  async function onScanPress() {
    try {
      const cameraPermission = await ImagePicker.getCameraPermissionsAsync();
      if (!cameraPermission.granted && !cameraPermission.canAskAgain) {
        Alert.alert(
          'Camera blocked',
          'Camera permission is blocked. Enable it in phone settings and try again.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open settings', onPress: () => Linking.openSettings() },
          ]
        );
        return;
      }

      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission required', 'Camera permission is required to scan receipts.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        quality: 0.7,
        allowsEditing: false,
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        base64: true,
      });

      if (result.canceled || !result.assets?.[0]) {
        return;
      }

      const selected = result.assets[0];
      if (!selected.base64) {
        Alert.alert('Image error', 'Could not read the image. Please try again.');
        return;
      }

      setIsProcessing(true);
      const extracted = await extractReceiptData({ imageBase64: selected.base64 });

      setDraftReceipt({
        imageUri: selected.uri,
        date: new Date().toISOString().slice(0, 10),
        items: extracted.items,
        total: extracted.total,
      });

      router.push('/confirm');
    } catch (error) {
      Alert.alert('Processing failed', error.message || 'Could not process this receipt.');
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Scan your grocery receipt</Text>
      <Text style={styles.subtitle}>Take a clear photo. We will extract item names, prices, and total.</Text>

      {isProcessing ? (
        <View style={styles.processingBox}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.processingText}>Analyzing receipt...</Text>
        </View>
      ) : (
        <Pressable style={styles.primaryButton} onPress={onScanPress}>
          <Text style={styles.primaryButtonText}>Take Photo</Text>
        </Pressable>
      )}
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
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0e1116',
  },
  subtitle: {
    fontSize: 16,
    color: '#546170',
    marginTop: 10,
    lineHeight: 22,
    marginBottom: 28,
  },
  processingBox: {
    marginTop: 26,
    alignItems: 'center',
    gap: 14,
  },
  processingText: {
    fontSize: 16,
    color: '#1b2430',
  },
  primaryButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

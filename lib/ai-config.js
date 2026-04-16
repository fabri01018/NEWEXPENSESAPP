import Constants from 'expo-constants';

import { getOpenAiApiKey } from '@/lib/database';

const DEFAULT_OPENAI_MODEL = 'gpt-4.1-mini';
const DEFAULT_ANTHROPIC_MODEL = 'claude-opus-4-6';

function readString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function detectProvider(apiKey) {
  if (readString(apiKey).toLowerCase().startsWith('sk-ant-')) {
    return 'anthropic';
  }

  return 'openai';
}

export async function getAiConfig() {
  const extra = Constants.expoConfig?.extra ?? {};
  const savedApiKey = await getOpenAiApiKey();

  const apiKey =
    readString(savedApiKey) ||
    readString(process.env.EXPO_PUBLIC_OPENAI_API_KEY) ||
    readString(extra.openAiApiKey);

  const provider = detectProvider(apiKey);

  const openAiModel =
    readString(process.env.EXPO_PUBLIC_OPENAI_MODEL) ||
    readString(extra.openAiModel) ||
    DEFAULT_OPENAI_MODEL;

  const anthropicModel =
    readString(process.env.EXPO_PUBLIC_ANTHROPIC_MODEL) ||
    readString(extra.anthropicModel) ||
    DEFAULT_ANTHROPIC_MODEL;

  const model = provider === 'anthropic' ? anthropicModel : openAiModel;

  return { apiKey, provider, model };
}

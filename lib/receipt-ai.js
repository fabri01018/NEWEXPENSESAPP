import * as Network from 'expo-network';
import { getAiConfig } from '@/lib/ai-config';

function extractJsonObject(text) {
  if (!text) {
    throw new Error('The AI response is empty.');
  }

  const trimmed = text.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return JSON.parse(trimmed);
  }

  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error('Unable to find JSON in the AI response.');
  }

  return JSON.parse(match[0]);
}

function toPrice(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === 'string') {
    const normalized = value.replace(',', '.').replace(/[^\d.]/g, '');
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function normalizeExtraction(rawData) {
  const rawItems = Array.isArray(rawData?.items) ? rawData.items : [];
  const items = rawItems
    .map((item, idx) => ({
      id: `${Date.now()}-${idx}`,
      name: String(item?.name ?? '').trim(),
      price: toPrice(item?.price),
    }))
    .filter((item) => item.name.length > 0);

  const providedTotal = toPrice(rawData?.total);
  const computedTotal = items.reduce((sum, item) => sum + item.price, 0);

  return {
    items,
    total: providedTotal > 0 ? providedTotal : computedTotal,
  };
}

function getOutputText(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim().length > 0) {
    return data.output_text;
  }

  if (Array.isArray(data?.output)) {
    const textParts = [];
    for (const outputItem of data.output) {
      if (!Array.isArray(outputItem?.content)) {
        continue;
      }

      for (const contentItem of outputItem.content) {
        if (typeof contentItem?.text === 'string') {
          textParts.push(contentItem.text);
        }
      }
    }
    return textParts.join('\n');
  }

  return '';
}

function getAnthropicOutputText(data) {
  if (!Array.isArray(data?.content)) {
    return '';
  }

  return data.content
    .filter((item) => item?.type === 'text' && typeof item?.text === 'string')
    .map((item) => item.text)
    .join('\n');
}

function getApiErrorMessage(provider, status, errorText) {
  let parsedError = null;

  try {
    parsedError = JSON.parse(errorText);
  } catch {
    parsedError = null;
  }

  const errorCode = parsedError?.error?.code;
  const errorType = parsedError?.error?.type;
  const providerMessage = parsedError?.error?.message;

  if (provider === 'anthropic') {
    if (status === 401 || status === 403 || errorType === 'authentication_error') {
      return 'Anthropic rejected the API key. Please save a valid Anthropic API key (for example: sk-ant-...) in the home screen settings.';
    }
  } else if (status === 401 || errorCode === 'invalid_api_key' || errorType === 'invalid_request_error') {
    return 'OpenAI rejected the API key. Please save a valid OpenAI API key (for example: sk-proj-...) in the home screen settings.';
  }

  if (typeof providerMessage === 'string' && providerMessage.trim().length > 0) {
    return `AI API request failed (${status}): ${providerMessage.trim()}`;
  }

  return `AI API request failed (${status}).`;
}

export async function extractReceiptData({ imageBase64 }) {
  const networkState = await Network.getNetworkStateAsync();
  if (!networkState.isConnected || !networkState.isInternetReachable) {
    throw new Error('No internet connection. Connect to the internet and try again.');
  }

  const { apiKey, provider, model } = await getAiConfig();

  if (!apiKey) {
    throw new Error(
      'Missing API key. Tap "Insert your AI API key" on the home screen first.'
    );
  }

  const prompt = [
    'Extract all grocery items from this receipt image.',
    'Return ONLY valid JSON with this structure:',
    '{ "items": [ { "name": "ITEM NAME", "price": 1.23 } ], "total": 12.34 }',
    'Keep item names exactly as written when possible.',
    'Use decimal numbers for prices.',
  ].join('\n');

  const response =
    provider === 'anthropic'
      ? await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model,
            max_tokens: 800,
            messages: [
              {
                role: 'user',
                content: [
                  { type: 'text', text: prompt },
                  {
                    type: 'image',
                    source: {
                      type: 'base64',
                      media_type: 'image/jpeg',
                      data: imageBase64,
                    },
                  },
                ],
              },
            ],
          }),
        })
      : await fetch('https://api.openai.com/v1/responses', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            max_output_tokens: 800,
            input: [
              {
                role: 'user',
                content: [
                  { type: 'input_text', text: prompt },
                  { type: 'input_image', image_url: `data:image/jpeg;base64,${imageBase64}` },
                ],
              },
            ],
          }),
        });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(getApiErrorMessage(provider, response.status, errorText));
  }

  const data = await response.json();
  const outputText = provider === 'anthropic' ? getAnthropicOutputText(data) : getOutputText(data);
  const json = extractJsonObject(outputText);

  return normalizeExtraction(json);
}

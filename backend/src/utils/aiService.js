let OpenAI;
const demoMode = () => process.env.AI_DEMO_MODE === 'true';
let activeKeyIndex = 0;

const getApiKeys = () => {
  const configuredKeys = process.env.OPENAI_API_KEYS
    ? process.env.OPENAI_API_KEYS.split(',').map((key) => key.trim()).filter(Boolean)
    : [];
  return configuredKeys.length > 0 ? configuredKeys : [process.env.OPENAI_API_KEY].filter(Boolean);
};

const getClient = async (apiKey) => {
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured');
  }
  // Load the OpenAI SDK only when an AI request is made. This keeps the API
  // available when AI is not configured and avoids loading an incompatible
  // SDK before the rest of the backend can start.
  if (!OpenAI) {
    ({ default: OpenAI } = await import('openai'));
  }
  return new OpenAI({
    apiKey,
    baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
  });
};

const isKeyLimitError = (error) => {
  const message = String(error && error.message || '').toLowerCase();
  return error && (error.status === 429 || error.code === 'insufficient_quota'
    || message.includes('rate limit') || message.includes('quota')
    || message.includes('exceeded') || message.includes('too many requests'));
};

const withKeyFailover = async (operation) => {
  const keys = getApiKeys();
  if (keys.length === 0) throw new Error('OPENAI_API_KEY is not configured');

  let lastError;
  for (let attempt = 0; attempt < keys.length; attempt += 1) {
    const index = (activeKeyIndex + attempt) % keys.length;
    try {
      const result = await operation(await getClient(keys[index]));
      activeKeyIndex = (index + 1) % keys.length;
      return result;
    } catch (error) {
      lastError = error;
      if (!isKeyLimitError(error) || attempt === keys.length - 1) throw error;
      activeKeyIndex = (index + 1) % keys.length;
      console.warn(`OpenAI key ${index + 1} hit its limit; trying the next configured key.`);
    }
  }
  throw lastError;
};

const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

/**
 * Generate a compelling product description using AI
 */
export const generateProductDescription = async (name, category = '', brand = '', features = '') => {
  if (demoMode()) {
    return `${name} is a thoughtfully designed ${category || 'everyday'} product${brand ? ` from ${brand}` : ''}. `
      + `It combines practical features with dependable quality for comfortable, convenient use. `
      + `${features ? `Highlights include ${features}. ` : ''}A great choice for shoppers looking for value and reliability.`;
  }
  const prompt = `You are an expert e-commerce copywriter. Write a compelling, SEO-friendly product description (150-250 words) for the following product.

Product Name: ${name}
Category: ${category || 'General'}
Brand: ${brand || 'Not specified'}
Key Features: ${features || 'Not specified'}

Guidelines:
- Highlight benefits, not just features
- Use persuasive but honest language
- Include a short call-to-action feel
- Make it scannable with short paragraphs
- Do not invent technical specs that aren't provided
- Write in second person ("you will love...") when appropriate

Return ONLY the description text, no titles or markdown.`;

  const completion = await withKeyFailover((client) => client.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 400,
  }));

  return completion.choices[0] && completion.choices[0].message && completion.choices[0].message.content
    ? completion.choices[0].message.content.trim()
    : 'Description generation failed.';
};

/**
 * Generate relevant tags for a product
 */
export const generateProductTags = async (name, category = '') => {
  if (demoMode()) {
    return [name, category, 'quality', 'value', 'shopai'].filter(Boolean).map((tag) => tag.toLowerCase());
  }
  const prompt = `Generate 5-8 relevant, short SEO tags (single words or 2-word phrases) for this product.
Product: ${name}
Category: ${category}

Return ONLY a comma-separated list of tags, nothing else. Example: wireless, bluetooth, noise-cancelling, premium`;

  const completion = await withKeyFailover((client) => client.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.5,
    max_tokens: 100,
  }));

  const text = completion.choices[0] && completion.choices[0].message && completion.choices[0].message.content
    ? completion.choices[0].message.content.trim()
    : '';
  return text
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 8);
};

/**
 * AI Product Recommendations based on a product or user interest
 */
export const getAIRecommendations = async (productName, category, allProductsSummary) => {
  if (demoMode()) {
    return allProductsSummary
      .split('\n')
      .map((line) => line.split('|').pop().trim())
      .filter(Boolean)
      .slice(0, 3);
  }
  const prompt = `You are a smart shopping assistant. Based on the following product the user is viewing, suggest 3 related or complementary products from the catalog summary.

Current Product: ${productName} (Category: ${category})

Available products (name | category | id):
${allProductsSummary}

Return a JSON array of exactly 3 product IDs that would be good recommendations. Example: ["id1", "id2", "id3"]
Only return the JSON array, no explanation.`;

  const completion = await withKeyFailover((client) => client.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.4,
    max_tokens: 150,
  }));

  try {
    const content = completion.choices[0] && completion.choices[0].message && completion.choices[0].message.content
      ? completion.choices[0].message.content.trim()
      : '[]';
    const match = content.match(/\[[\s\S]*\]/);
    return match ? JSON.parse(match[0]) : [];
  } catch {
    return [];
  }
};

/**
 * AI Shopping Assistant / Chatbot reply
 */
export const chatWithAI = async (messages, productContext = '') => {
  if (demoMode()) {
    const lastMessage = messages[messages.length - 1];
    const question = lastMessage && lastMessage.content ? lastMessage.content : '';
    return `Demo Meenakshi AI Commerce: I can help you browse products, compare options, and place an order. `
      + `${productContext ? `You are viewing ${productContext.split(' - ')[0]}. ` : ''}`
      + `${question ? `You asked: “${question}”` : 'What would you like to shop for?'}`;
  }
  const systemPrompt = `You are the Meenakshi AI Commerce assistant, a helpful and friendly shopping assistant for an online store.
You help customers find products, answer questions about shipping, returns, and product details.
Be concise, helpful, and enthusiastic. If you don't know something specific about inventory, say so politely.
${productContext ? `Current product context: ${productContext}` : ''}
Keep responses under 150 words unless the user asks for detail.`;

  const completion = await withKeyFailover((client) => client.chat.completions.create({
    model,
    messages: [{ role: 'system', content: systemPrompt }, ...messages],
    temperature: 0.7,
    max_tokens: 300,
  }));

  return completion.choices[0] && completion.choices[0].message && completion.choices[0].message.content
    ? completion.choices[0].message.content.trim()
    : 'Sorry, I could not generate a response.';
};

import OpenAI from 'openai';

const getClient = () => {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not configured');
  }
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
  });
};

const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

/**
 * Generate a compelling product description using AI
 */
export const generateProductDescription = async (name, category = '', brand = '', features = '') => {
  const client = getClient();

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

  const completion = await client.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 400,
  });

  return completion.choices[0]?.message?.content?.trim() || 'Description generation failed.';
};

/**
 * Generate relevant tags for a product
 */
export const generateProductTags = async (name, category = '') => {
  const client = getClient();

  const prompt = `Generate 5-8 relevant, short SEO tags (single words or 2-word phrases) for this product.
Product: ${name}
Category: ${category}

Return ONLY a comma-separated list of tags, nothing else. Example: wireless, bluetooth, noise-cancelling, premium`;

  const completion = await client.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.5,
    max_tokens: 100,
  });

  const text = completion.choices[0]?.message?.content?.trim() || '';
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
  const client = getClient();

  const prompt = `You are a smart shopping assistant. Based on the following product the user is viewing, suggest 3 related or complementary products from the catalog summary.

Current Product: ${productName} (Category: ${category})

Available products (name | category | id):
${allProductsSummary}

Return a JSON array of exactly 3 product IDs that would be good recommendations. Example: ["id1", "id2", "id3"]
Only return the JSON array, no explanation.`;

  const completion = await client.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.4,
    max_tokens: 150,
  });

  try {
    const content = completion.choices[0]?.message?.content?.trim() || '[]';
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
  const client = getClient();

  const systemPrompt = `You are ShopAI, a helpful and friendly shopping assistant for an online store.
You help customers find products, answer questions about shipping, returns, and product details.
Be concise, helpful, and enthusiastic. If you don't know something specific about inventory, say so politely.
${productContext ? `Current product context: ${productContext}` : ''}
Keep responses under 150 words unless the user asks for detail.`;

  const completion = await client.chat.completions.create({
    model,
    messages: [{ role: 'system', content: systemPrompt }, ...messages],
    temperature: 0.7,
    max_tokens: 300,
  });

  return completion.choices[0]?.message?.content?.trim() || 'Sorry, I could not generate a response.';
};

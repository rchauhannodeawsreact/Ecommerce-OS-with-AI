import Product from '../models/Product.js';
import { chatWithAI, getAIRecommendations } from '../utils/aiService.js';

// @desc    Chat with AI shopping assistant
// @route   POST /api/ai/chat
export const aiChat = async (req, res) => {
  try {
    const { messages, productId } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ message: 'Messages array is required' });
    }

    let productContext = '';
    if (productId) {
      const product = await Product.findById(productId).select('name description price category brand');
      if (product) {
        productContext = `${product.name} - ${product.category} - $${product.price}. ${product.description ? product.description.slice(0, 200) : ''}`;
      }
    }

    const reply = await chatWithAI(messages, productContext);
    res.json({ reply });
  } catch (error) {
    console.error('AI Chat error:', error.message);
    res.status(500).json({
      message: error.message.includes('API_KEY')
        ? 'AI service is not configured. Please add OPENAI_API_KEY.'
        : 'AI service temporarily unavailable',
    });
  }
};

// @desc    Get AI product recommendations
// @route   GET /api/ai/recommendations/:productId
export const getRecommendations = async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Get a sample of other products for context
    const otherProducts = await Product.find({
      _id: { $ne: product._id },
      status: 'active',
      category: product.category,
    })
      .select('name category')
      .limit(20);

    // Fallback if few products
    let products = otherProducts;
    if (products.length < 5) {
      products = await Product.find({ _id: { $ne: product._id }, status: 'active' })
        .select('name category')
        .limit(20);
    }

    const summary = products.map((p) => `${p.name} | ${p.category} | ${p._id}`).join('\n');

    let recommendedIds = [];
    try {
      recommendedIds = await getAIRecommendations(product.name, product.category, summary);
    } catch (aiErr) {
      console.error('AI recommendation failed, using category fallback');
    }

    // Fallback: same category products
    if (!recommendedIds || recommendedIds.length === 0) {
      const fallback = await Product.find({
        _id: { $ne: product._id },
        category: product.category,
        status: 'active',
      })
        .limit(3)
        .populate('seller', 'name storeName');
      return res.json({ products: fallback, source: 'category' });
    }

    const recommendedProducts = await Product.find({
      _id: { $in: recommendedIds },
      status: 'active',
    }).populate('seller', 'name storeName');

    res.json({ products: recommendedProducts, source: 'ai' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

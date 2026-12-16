import Product from '../models/Product.js';
import { generateProductDescription, generateProductTags } from '../utils/aiService.js';

// @desc    Get all products (with search, filter, pagination)
// @route   GET /api/products
export const getProducts = async (req, res) => {
  try {
    const pageSize = Number(req.query.limit) || 12;
    const page = Number(req.query.page) || 1;
    const keyword = req.query.keyword
      ? { $text: { $search: req.query.keyword } }
      : {};
    const category = req.query.category ? { category: req.query.category } : {};
    const minPrice = req.query.minPrice ? { price: { $gte: Number(req.query.minPrice) } } : {};
    const maxPrice = req.query.maxPrice
      ? { price: { ...(minPrice.price || {}), $lte: Number(req.query.maxPrice) } }
      : minPrice;

    const filter = {
      status: 'active',
      ...keyword,
      ...category,
      ...maxPrice,
    };

    const count = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .populate('seller', 'name storeName')
      .sort(req.query.sort === 'price_asc' ? { price: 1 } : req.query.sort === 'price_desc' ? { price: -1 } : { createdAt: -1 })
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    res.json({
      products,
      page,
      pages: Math.ceil(count / pageSize),
      total: count,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single product
// @route   GET /api/products/:id
export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('seller', 'name storeName storeDescription');
    if (product) {
      res.json(product);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create product (Seller only)
// @route   POST /api/products
export const createProduct = async (req, res) => {
  try {
    const { name, description, price, discountPrice, category, brand, stock, tags, images, useAI } = req.body;

    let finalDescription = description;
    let finalTags = tags || [];
    let aiGenerated = false;

    // AI Enhancement
    if (useAI && (process.env.OPENAI_API_KEY || process.env.AI_DEMO_MODE === 'true')) {
      try {
        if (!description || description.length < 20) {
          finalDescription = await generateProductDescription(name, category, brand);
          aiGenerated = true;
        }
        if (!tags || tags.length === 0) {
          finalTags = await generateProductTags(name, category);
        }
      } catch (aiError) {
        console.error('AI generation failed:', aiError.message);
        // Continue without AI if it fails
      }
    }

    const product = await Product.create({
      name,
      description: finalDescription,
      price,
      discountPrice,
      category,
      brand,
      stock,
      tags: finalTags,
      images: images || [],
      seller: req.user._id,
      aiGeneratedDescription: aiGenerated,
    });

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Only owner or admin
    if (product.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const fields = ['name', 'description', 'price', 'discountPrice', 'category', 'brand', 'stock', 'tags', 'images', 'status', 'isFeatured'];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) product[field] = req.body[field];
    });

    const updated = await product.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    if (product.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await product.deleteOne();
    res.json({ message: 'Product removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get products by seller
// @route   GET /api/products/seller/my
export const getMyProducts = async (req, res) => {
  try {
    const products = await Product.find({ seller: req.user._id }).sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create product review
// @route   POST /api/products/:id/reviews
export const createProductReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const alreadyReviewed = product.reviews.find(
      (r) => r.user.toString() === req.user._id.toString()
    );
    if (alreadyReviewed) {
      return res.status(400).json({ message: 'Product already reviewed' });
    }

    product.reviews.push({
      user: req.user._id,
      name: req.user.name,
      rating: Number(rating),
      comment,
    });

    product.numReviews = product.reviews.length;
    product.ratings =
      product.reviews.reduce((acc, item) => item.rating + acc, 0) / product.reviews.length;

    await product.save();
    res.status(201).json({ message: 'Review added' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    AI: Generate description for a product name
// @route   POST /api/products/ai/generate-description
export const aiGenerateDescription = async (req, res) => {
  try {
    const { name, category, brand, features } = req.body;
    if (!name) {
      return res.status(400).json({ message: 'Product name is required' });
    }
    const description = await generateProductDescription(name, category, brand, features);
    res.json({ description });
  } catch (error) {
    res.status(500).json({ message: error.message || 'AI service unavailable' });
  }
};

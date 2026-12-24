import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';
import Product from '../models/Product.js';
import connectDB from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const seedData = async () => {
  try {
    await connectDB();

    // Clear existing
    await User.deleteMany();
    await Product.deleteMany();

    // Create users
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@shopai.com',
      password: 'admin123',
      role: 'admin',
    });

    const seller1 = await User.create({
      name: 'Tech Store',
      email: 'seller@tech.com',
      password: 'seller123',
      role: 'seller',
      storeName: 'TechNova Gadgets',
      storeDescription: 'Premium electronics and smart gadgets',
    });

    const seller2 = await User.create({
      name: 'Fashion Hub',
      email: 'seller@fashion.com',
      password: 'seller123',
      role: 'seller',
      storeName: 'StyleAvenue',
      storeDescription: 'Trendy fashion for everyone',
    });

    const buyer = await User.create({
      name: 'John Buyer',
      email: 'buyer@example.com',
      password: 'buyer123',
      role: 'buyer',
    });

    // Sample products
    const products = [
      {
        name: 'Wireless Noise Cancelling Headphones',
        description:
          'Experience pure sound with these premium wireless headphones. Featuring active noise cancellation, 30-hour battery life, and crystal-clear audio. Perfect for travel, work, or immersion in your favorite music.',
        price: 149.99,
        discountPrice: 119.99,
        category: 'Electronics',
        brand: 'SoundMax',
        stock: 50,
        seller: seller1._id,
        tags: ['wireless', 'headphones', 'noise-cancelling', 'bluetooth'],
        images: [{ url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500' }],
        isFeatured: true,
        ratings: 4.5,
        numReviews: 12,
      },
      {
        name: 'Smart Fitness Watch Pro',
        description:
          'Track your health and stay connected. Heart rate monitor, GPS, sleep tracking, and 100+ sport modes. Water resistant up to 50m. Stylish design that works for any occasion.',
        price: 199.99,
        category: 'Electronics',
        brand: 'FitLife',
        stock: 35,
        seller: seller1._id,
        tags: ['smartwatch', 'fitness', 'health', 'gps'],
        images: [{ url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500' }],
        isFeatured: true,
        ratings: 4.7,
        numReviews: 28,
      },
      {
        name: 'Minimalist Leather Backpack',
        description:
          'Crafted from genuine leather, this backpack combines style and functionality. Multiple compartments, laptop sleeve (up to 15"), and durable construction for everyday use or travel.',
        price: 89.99,
        discountPrice: 69.99,
        category: 'Fashion',
        brand: 'UrbanCarry',
        stock: 40,
        seller: seller2._id,
        tags: ['backpack', 'leather', 'travel', 'laptop'],
        images: [{ url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500' }],
        ratings: 4.3,
        numReviews: 9,
      },
      {
        name: 'Organic Green Tea Collection',
        description:
          'A curated set of 5 premium organic green teas. Sourced from high-altitude gardens. Rich in antioxidants, perfect for a healthy lifestyle. Beautiful gift packaging included.',
        price: 34.99,
        category: 'Food',
        brand: 'Leaf & Soul',
        stock: 100,
        seller: seller2._id,
        tags: ['tea', 'organic', 'green-tea', 'gift'],
        images: [{ url: 'https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=500' }],
        ratings: 4.8,
        numReviews: 45,
      },
      {
        name: 'Ergonomic Office Chair',
        description:
          'Work in comfort all day. Adjustable lumbar support, breathable mesh back, 4D armrests, and smooth-rolling casters. Supports up to 300 lbs. Transform your home office.',
        price: 249.99,
        discountPrice: 199.99,
        category: 'Home & Living',
        brand: 'ComfortZone',
        stock: 20,
        seller: seller1._id,
        tags: ['chair', 'office', 'ergonomic', 'furniture'],
        images: [{ url: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=500' }],
        isFeatured: true,
        ratings: 4.6,
        numReviews: 17,
      },
      {
        name: 'Classic Denim Jacket',
        description:
          'Timeless style meets modern fit. Premium stretch denim, button-front design, and versatile wash. Layer it over tees or under coats — an essential wardrobe staple for every season.',
        price: 79.99,
        category: 'Fashion',
        brand: 'DenimCo',
        stock: 60,
        seller: seller2._id,
        tags: ['jacket', 'denim', 'casual', 'unisex'],
        images: [{ url: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=500' }],
        ratings: 4.4,
        numReviews: 22,
      },
      {
        name: 'Handblock Cotton Kurta Set',
        description:
          'A breathable handblock-printed cotton kurta set with matching pants and a soft dupatta. Comfortable, colorful, and ideal for everyday wear or festive gatherings.',
        price: 39.99,
        discountPrice: 32.99,
        category: 'Fashion',
        brand: 'RangRiwaaz',
        stock: 28,
        seller: seller2._id,
        tags: ['kurta', 'cotton', 'ethnic-wear', 'handblock', 'women'],
        images: [{ url: 'https://images.unsplash.com/photo-1583391733956-6c78276477e2?w=500' }],
        isFeatured: true,
        ratings: 4.6,
        numReviews: 14,
      },
      {
        name: 'Organic Linen Oversized Shirt',
        description:
          'A relaxed-fit linen shirt made for warm days. Features a clean collar, durable stitching, and a versatile silhouette that works for casual and smart-casual outfits.',
        price: 29.99,
        category: 'Fashion',
        brand: 'UrbanWeave',
        stock: 45,
        seller: seller2._id,
        tags: ['shirt', 'linen', 'casual', 'unisex', 'summer'],
        images: [{ url: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=500' }],
        ratings: 4.4,
        numReviews: 11,
      },
      {
        name: 'Embroidered Festive Anarkali',
        description:
          'A flowing Anarkali dress with delicate embroidery, soft lining, and a flattering floor-length cut. Designed for celebrations, family events, and festive evenings.',
        price: 64.99,
        discountPrice: 54.99,
        category: 'Fashion',
        brand: 'NoorEthnic',
        stock: 18,
        seller: seller2._id,
        tags: ['anarkali', 'ethnic-wear', 'festive', 'embroidered', 'women'],
        images: [{ url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=500' }],
        isFeatured: true,
        ratings: 4.8,
        numReviews: 19,
      },
      {
        name: 'Bikaneri Bhujia — Classic',
        description:
          'Crisp, fine sev prepared in the traditional Bikaneri style with gram flour and aromatic spices. A crunchy teatime favorite packed fresh for everyday snacking.',
        price: 4.99,
        category: 'Food',
        brand: 'Bikaner Zaika',
        stock: 120,
        seller: seller2._id,
        tags: ['bikaneri', 'bhujia', 'namkeen', 'snacks', 'vegetarian'],
        images: [{ url: 'https://images.unsplash.com/photo-1621939514649-280e2aa55345?w=500' }],
        isFeatured: true,
        ratings: 4.7,
        numReviews: 31,
      },
      {
        name: 'Bikaneri Namkeen Combo Pack',
        description:
          'A snack box featuring Bikaneri bhujia, spicy dalmoth, masala peanuts, and crunchy sev. Great for sharing, gifting, or keeping stocked for guests.',
        price: 12.99,
        discountPrice: 10.99,
        category: 'Food',
        brand: 'Bikaner Zaika',
        stock: 75,
        seller: seller2._id,
        tags: ['bikaneri', 'namkeen', 'combo', 'gift-box', 'snacks'],
        images: [{ url: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500' }],
        isFeatured: true,
        ratings: 4.8,
        numReviews: 26,
      },
      {
        name: 'Masala Moong Dal Namkeen',
        description:
          'Crunchy fried moong dal seasoned with a balanced blend of chili, black salt, and traditional Indian spices. Fresh, savory, and perfect with tea.',
        price: 5.49,
        category: 'Food',
        brand: 'Bikaner Zaika',
        stock: 95,
        seller: seller2._id,
        tags: ['moong-dal', 'namkeen', 'spicy', 'snacks', 'tea-time'],
        images: [{ url: 'https://images.unsplash.com/photo-1599599810694-57a7a55f2e4e?w=500' }],
        ratings: 4.5,
        numReviews: 17,
      },
      {
        name: 'Panchratan Dry Fruit Namkeen',
        description:
          'A premium savory mix of roasted nuts, raisins, sev, and seasoned lentils. A rich Bikaneri-inspired snack for festive serving and thoughtful gifting.',
        price: 14.99,
        category: 'Food',
        brand: 'Bikaner Zaika',
        stock: 42,
        seller: seller2._id,
        tags: ['dry-fruit', 'namkeen', 'premium', 'gift', 'bikaneri'],
        images: [{ url: 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=500' }],
        ratings: 4.6,
        numReviews: 13,
      },
    ];

    await Product.insertMany(products);

    console.log('✅ Seed data created successfully!');
    console.log('\nDemo Accounts:');
    console.log('Admin:  admin@shopai.com / admin123');
    console.log('Seller: seller@tech.com / seller123');
    console.log('Seller: seller@fashion.com / seller123');
    console.log('Buyer:  buyer@example.com / buyer123');

    process.exit(0);
  } catch (error) {
    if (error.name === 'MongooseServerSelectionError') {
      console.error(`Seed error: MongoDB is unavailable at ${process.env.MONGODB_URI}`);
      console.error('Start MongoDB or set MONGODB_URI to a reachable MongoDB instance, then retry.');
    } else {
      console.error('Seed error:', error);
    }
    process.exit(1);
  }
};

seedData();

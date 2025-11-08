const mongoose = require('mongoose');

async function connectDB(uri) {
  if (!uri) {
    console.error('❌ MONGO_URI is not defined. Please set .env at project root.');
    process.exit(1);
  }
  try {
    await mongoose.connect(uri, { maxPoolSize: 20 });
    console.log('✅ MongoDB connected');
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  }
}

module.exports = connectDB;

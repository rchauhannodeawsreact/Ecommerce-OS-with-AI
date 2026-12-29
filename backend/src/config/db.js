import mongoose from 'mongoose';

let connectionPromise = null;

/**
 * Connect to MongoDB, reusing an active connection or an in-flight connection
 * attempt across serverless invocations.
 */
const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    const error = new Error('MONGODB_URI is not configured in environment');
    console.error(`Error: ${error.message}`);
    throw error;
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: Number(process.env.MONGODB_SERVER_SELECTION_TIMEOUT_MS) || 5000,
      })
      .then((conn) => {
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        return conn.connection;
      })
      .catch((error) => {
        console.error(`Error: ${error.message}`);
        throw error;
      })
      .finally(() => {
        connectionPromise = null;
      });
  }

  return connectionPromise;
};

export default connectDB;

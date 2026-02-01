import mongoose from 'mongoose';
import { GLOBAL_ENV } from '../env';

let connecting: Promise<typeof mongoose> | null = null;

const connectMongoDB = async (): Promise<void> => {
    try {
        if (mongoose.connection.readyState === 1) {
            return; // already connected
        }
        if (!connecting) {
            const mongoURI = GLOBAL_ENV.MONGO.URI;
            const options = {
                serverSelectionTimeoutMS: 5000,
                socketTimeoutMS: 45000,
                family: 4
            } as any;
            connecting = mongoose.connect(mongoURI, options);
        }
        const conn = await connecting;
        console.log(`✅ MongoDB connection has been established successfully.`);
        // console.log(`   Host: ${conn.connection.host}`);
        // console.log(`   Database: ${conn.connection.name}`);
        mongoose.connection.on('error', (err: Error) => {
            console.error('❌ MongoDB connection error:', err);
        });
        mongoose.connection.on('disconnected', () => {
            console.log('⚠️  MongoDB disconnected');
        });
        mongoose.connection.on('reconnected', () => {
            console.log('🔄 MongoDB reconnected');
        });
    } catch (error: any) {
        connecting = null;
        console.error('❌ MongoDB connection failed:', error.message);
        throw error;
    }
};

export default connectMongoDB;

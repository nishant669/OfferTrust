import 'dotenv/config';
import app from './src/app.js';
import mongoose from 'mongoose';

const PORT = Number(process.env.PORT || 5000);
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET === 'replace_with_a_long_random_secret') {
  console.error('Startup blocked: set JWT_SECRET to a random secret of at least 32 characters in backend/.env.');
  process.exit(1);
}
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/offertrust', {
  serverSelectionTimeoutMS: 10000
}).then(() => {
  console.log('MongoDB connected');
  app.listen(PORT, () => console.log(`OfferTrust API running on http://localhost:${PORT}`));
}).catch(err => {
  console.error('MongoDB connection failed:', err.message);
  process.exit(1);
});

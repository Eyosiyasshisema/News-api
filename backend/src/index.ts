import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { errorHandler } from './middleware/error';
import authRoutes from './routes/authRoutes';
import articleRoutes from './routes/articleRoutes';
import { runDailyAnalyticsJob } from './jobs/analyticsJob';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/articles', articleRoutes);

app.use(errorHandler);
runDailyAnalyticsJob(); 
setInterval(runDailyAnalyticsJob, 24 * 60 * 60 * 1000); 

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
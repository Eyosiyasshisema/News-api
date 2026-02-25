import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const runDailyAnalyticsJob = async () => {
  console.log("📊 Starting Analytics Aggregation...");
  
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0); 

  try {
    const logs = await prisma.readLog.groupBy({
      by: ['articleId'],
      _count: { id: true },
      where: {
        readAt: { gte: today }
      }
    });

    // 2. Upsert into DailyAnalytics
    for (const log of logs) {
      await prisma.dailyAnalytics.upsert({
        where: {
          articleId_date: {
            articleId: log.articleId,
            date: today
          }
        },
        update: { viewCount: log._count.id },
        create: {
          articleId: log.articleId,
          date: today,
          viewCount: log._count.id
        }
      });
    }
    console.log("✅ Analytics updated successfully.");
  } catch (error) {
    console.error("❌ Analytics Job Failed:", error);
  }
};
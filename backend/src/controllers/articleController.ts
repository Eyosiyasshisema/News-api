import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { sendResponse, sendPaginatedResponse } from '../utils/response';

const prisma = new PrismaClient();
const readCache = new Map<string, number>();
// --- AUTHOR ONLY ACTIONS ---

export const createArticle = async (req: Request, res: Response) => {
  const { title, content, category, status } = req.body;
  const authorId = req.user!.userId;

  if (!title || title.length < 1 || title.length > 150) {
    return sendResponse(res, 400, false, "Invalid title", null, ["Title must be 1-150 characters"]);
  }
  if (!content || content.length < 50) {
    return sendResponse(res, 400, false, "Content too short", null, ["Content must be at least 50 characters"]);
  }

  try {
    const article = await prisma.article.create({
      data: {
        title,
        content,
        category,
        status: status || 'Draft',
        authorId
      }
    });
    return sendResponse(res, 201, true, "Article created", article);
  } catch (error: any) {
    return sendResponse(res, 500, false, "Error creating article", null, [error.message]);
  }
};

export const updateArticle = async (req: Request, res: Response) => {
  const id = req.params.id as string; // Fixed: Explicit cast
  const { title, content, category, status } = req.body;
  const userId = req.user!.userId;

  try {
    const article = await prisma.article.findUnique({ where: { id } });

    if (!article) return sendResponse(res, 404, false, "Article not found");
    
    if (article.authorId !== userId) {
      return sendResponse(res, 403, false, "Forbidden", null, ["You can only edit your own articles"]);
    }

    const updated = await prisma.article.update({
      where: { id },
      data: { title, content, category, status }
    });

    return sendResponse(res, 200, true, "Article updated", updated);
  } catch (error: any) {
    return sendResponse(res, 500, false, "Error updating article", null, [error.message]);
  }
};

export const softDeleteArticle = async (req: Request, res: Response) => {
  const id = req.params.id as string; // Fixed: Explicit cast
  const userId = req.user!.userId;

  try {
    const article = await prisma.article.findUnique({ where: { id } });

    if (!article) return sendResponse(res, 404, false, "Article not found");
    if (article.authorId !== userId) {
      return sendResponse(res, 403, false, "Forbidden", null, ["You can only delete your own articles"]);
    }

    await prisma.article.update({
      where: { id },
      data: { deletedAt: new Date() }
    });

    return sendResponse(res, 200, true, "Article soft-deleted successfully");
  } catch (error: any) {
    return sendResponse(res, 500, false, "Error deleting article", null, [error.message]);
  }
};

export const getMyArticles = async (req: Request, res: Response) => {
  const authorId = req.user!.userId;
  const page = parseInt(req.query.page as string) || 1;
  const size = parseInt(req.query.size as string) || 10;

  try {
    const [articles, total] = await prisma.$transaction([
      prisma.article.findMany({
        where: { authorId },
        skip: (page - 1) * size,
        take: size,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.article.count({ where: { authorId } })
    ]);

    return sendPaginatedResponse(res, 200, "Your articles fetched", articles, page, size, total);
  } catch (error: any) {
    return sendResponse(res, 500, false, "Error fetching articles", null, [error.message]);
  }
};

// --- PUBLIC ACTIONS ---

export const getPublicArticles = async (req: Request, res: Response) => {
  const { category, author, q } = req.query;
  const page = parseInt(req.query.page as string) || 1;
  const size = parseInt(req.query.size as string) || 10;

  const where: any = {
    status: 'Published',
    deletedAt: null,
  };

  if (category) where.category = category as string;
  if (author) where.author = { name: { contains: author as string, mode: 'insensitive' } };
  if (q) where.title = { contains: q as string, mode: 'insensitive' };

  try {
    const [articles, total] = await prisma.$transaction([
      prisma.article.findMany({
        where,
        skip: (page - 1) * size,
        take: size,
        orderBy: { createdAt: 'desc' },
        include: { author: { select: { name: true } } }
      }),
      prisma.article.count({ where })
    ]);

    return sendPaginatedResponse(res, 200, "Articles fetched", articles, page, size, total);
  } catch (error: any) {
    return sendResponse(res, 500, false, "Error fetching feed", null, [error.message]);
  }
};

export const getArticleById = async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const userId = req.user?.userId;

  try {
    const article = await prisma.article.findUnique({
      where: { id },
      include: { author: { select: { name: true } } }
    });

    if (!article || article.deletedAt) {
      return sendResponse(res, 404, false, "News article no longer available");
    }

    // --- BONUS: Rate Limiting Reads (10-second cooldown per user/article) ---
    // Create a unique key based on the Article ID and the User ID (or IP if guest)
    const cacheKey = `${id}-${userId || req.ip}`;
    const now = Date.now();
    const lastRead = readCache.get(cacheKey);

    // Only log if they haven't read this article in the last 10 seconds
    if (!lastRead || (now - lastRead) > 10000) {
      // TRIGGER READ LOG (Non-blocking)
      prisma.readLog.create({
        data: {
          articleId: article.id,
          readerId: userId || null
        }
      })
      .then(() => {
        // Update the cache with the current timestamp after successful log
        readCache.set(cacheKey, now);
      })
      .catch(err => console.error("Logging error:", err));
    }
    // -----------------------------------------------------------------------

    return sendResponse(res, 200, true, "Article fetched", article);
  } catch (error: any) {
    return sendResponse(res, 500, false, "Error fetching article", null, [error.message]);
  }
};
// --- DASHBOARD ---

export const getAuthorDashboard = async (req: Request, res: Response) => {
  const authorId = req.user!.userId;

  try {
    const articles = await prisma.article.findMany({
      where: { authorId, deletedAt: null },
      include: {
        dailyAnalytics: {
          select: { viewCount: true }
        }
      }
    });

    const dashboardData = articles.map(art => ({
      title: art.title,
      createdAt: art.createdAt,
      totalViews: art.dailyAnalytics.reduce((sum, record) => sum + record.viewCount, 0)
    }));

    return sendResponse(res, 200, true, "Dashboard data fetched", dashboardData);
  } catch (error: any) {
    return sendResponse(res, 500, false, "Error loading dashboard", null, [error.message]);
  }
};
import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { 
  createArticle, 
  updateArticle, 
  softDeleteArticle, 
  getMyArticles,
  getPublicArticles,
  getArticleById,
  getAuthorDashboard
} from '../controllers/articleController';
import jwt from 'jsonwebtoken';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

/**
 * 1. Public Routes (No Authentication required)
 */
router.get('/', getPublicArticles);

/**
 * 2. Optional Authentication Route (User Story 5)
 * Captures readerId from JWT if present, but doesn't block guests.
 */
router.get('/:id', (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { sub: string; role: any };
      req.user = { userId: decoded.sub, role: decoded.role };
    } catch (e) {
    }
  }
  next();
}, getArticleById);

/**
 * 3. Protected Author Routes
 */

router.use(authenticate, authorize(['author']));

router.get('/me', getMyArticles);
router.get('/author/dashboard', getAuthorDashboard);
router.post('/', createArticle);
router.put('/:id', updateArticle);
router.delete('/:id', softDeleteArticle);

export default router;
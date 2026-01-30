import { Router } from 'express';
import { getProducts } from './controllers/productController';
import { createOrder, cancelOrder, getOrder } from './controllers/orderController';
import prisma from './prisma';

const router = Router();

// Health Check
router.get('/health', async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({ status: 'ok', db: 'healthy' });
    } catch (error) {
        res.status(503).json({ status: 'error', db: 'unhealthy' });
    }
});

// Products
router.get('/api/products', getProducts);

// Orders
router.post('/api/orders', createOrder);
router.get('/api/orders/:id', getOrder);
router.put('/api/orders/:id/cancel', cancelOrder);

export default router;

import { Request, Response } from 'express';
import { orderService } from '../services/orderService';

export const createOrder = async (req: Request, res: Response) => {
    try {
        const { userId, items } = req.body;

        if (!userId || !items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: 'Invalid request body' });
        }

        const order = await orderService.createOrder(Number(userId), items);

        res.status(201).json({
            orderId: order.id,
            status: order.status,
            totalAmount: Number(order.totalAmount),
        });
    } catch (error: any) {
        console.error('Error creating order:', error);
        // Determine status code based on error type
        if (error.message.includes('Insufficient stock') || error.message.includes('not found')) {
            return res.status(400).json({ error: error.message });
        }
        if (error.message.includes('Concurrency conflict')) {
            return res.status(409).json({ error: error.message });
        }
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export const cancelOrder = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        if (!id) {
            return res.status(400).json({ error: 'Order ID required' });
        }

        const order = await orderService.cancelOrder(Number(id));

        res.json({
            orderId: order.id,
            status: order.status,
        });
    } catch (error: any) {
        console.error('Error canceling order:', error);
        if (error.message.includes('not found') || error.message.includes('Cannot cancel')) {
            return res.status(400).json({ error: error.message });
        }
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export const getOrder = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const order = await orderService.getOrder(Number(id));

        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        // Format response to match requirement
        const response = {
            orderId: order.id,
            status: order.status,
            totalAmount: Number(order.totalAmount),
            createdAt: order.createdAt.toISOString(),
            user: {
                id: order.user.id,
                email: order.user.email,
            },
            items: order.items.map((item: any) => ({
                productId: item.productId,
                productName: item.product.name,
                quantity: item.quantity,
                price: Number(item.price),
            })),
        };

        res.json(response);
    } catch (error) {
        console.error('Error fetching order:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

import { Request, Response } from 'express';
import prisma from '../prisma';

export const getProducts = async (req: Request, res: Response) => {
    try {
        const products = await prisma.product.findMany({
            select: {
                id: true,
                name: true,
                price: true,
                stock: true,
            },
        });
        // Ensure price is returned as number if needed, strictly Prisma returns Decimal as distinct object or string depending on config.
        // However, the check expects "price": "number" in JSON. 
        // JSON.stringify on Prisma Decimal usually preserves it or makes it string.
        // Let's map it to explicit number/string as per requirement if needed, but standard express json serialization might handle it.
        // Requirement schema: "price": "number".
        // I will map it to be safe.

        const formattedProducts = products.map((p: any) => ({
            ...p,
            price: Number(p.price)
        }));

        res.json(formattedProducts);
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

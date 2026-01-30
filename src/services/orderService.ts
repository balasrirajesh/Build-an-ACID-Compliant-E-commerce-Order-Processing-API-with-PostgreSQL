import prisma from '../prisma';
import { Prisma } from '@prisma/client';

export class OrderService {
    async createOrder(userId: number, items: { productId: number; quantity: number }[]) {
        return await prisma.$transaction(async (tx) => {
            let totalAmount = 0;
            const orderItemsData = [];

            for (const item of items) {
                // Optimistic Locking: Read product first
                const product = await tx.product.findUnique({
                    where: { id: item.productId },
                });

                if (!product) {
                    throw new Error(`Product ${item.productId} not found`);
                }

                if (product.stock < item.quantity) {
                    throw new Error(`Insufficient stock for product ${product.name}`);
                }

                // Attempt update with version check
                const updateResult = await tx.product.updateMany({
                    where: {
                        id: item.productId,
                        version: product.version, // Ensure version matches
                    },
                    data: {
                        stock: product.stock - item.quantity,
                        version: { increment: 1 },
                    },
                });

                if (updateResult.count === 0) {
                    throw new Error(`Concurrency conflict for product ${product.name}. Please try again.`);
                }

                const itemTotal = Number(product.price) * item.quantity;
                totalAmount += itemTotal;

                orderItemsData.push({
                    productId: item.productId,
                    quantity: item.quantity,
                    price: product.price,
                });
            }

            // Create Order
            const order = await tx.order.create({
                data: {
                    userId,
                    status: 'processing',
                    totalAmount: totalAmount,
                    items: {
                        create: orderItemsData,
                    },
                    payments: {
                        create: {
                            amount: totalAmount,
                            status: 'succeeded',
                        },
                    },
                },
            });

            return order;
        });
    }

    async cancelOrder(orderId: number) {
        return await prisma.$transaction(async (tx) => {
            const order = await tx.order.findUnique({
                where: { id: orderId },
                include: { items: true },
            });

            if (!order) {
                throw new Error('Order not found');
            }

            // Idempotency check
            if (order.status === 'cancelled') {
                return order; // No-op
            }

            if (order.status === 'shipped' || order.status === 'delivered') {
                throw new Error('Cannot cancel shipped or delivered order');
            }

            // Update Order Status
            const updatedOrder = await tx.order.update({
                where: { id: orderId },
                data: { status: 'cancelled' },
            });

            // Restore Inventory
            for (const item of order.items) {
                // Using atomic increment here. 
                // We could strictly use optimistic locking, but atomic increment is robust for restoration.
                // Also updating version to maintain versioning logic consistency.
                await tx.product.update({
                    where: { id: item.productId },
                    data: {
                        stock: { increment: item.quantity },
                        version: { increment: 1 },
                    },
                });
            }

            return updatedOrder;
        });
    }

    async getOrder(orderId: number) {
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                user: {
                    select: { id: true, email: true }
                },
                items: {
                    include: {
                        product: {
                            select: { name: true }
                        }
                    }
                }
            }
        });
        return order;
    }
}

export const orderService = new OrderService();

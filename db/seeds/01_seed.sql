INSERT INTO "users" ("id", "email", "password", "created_at") VALUES
(1, 'testuser@example.com', 'password123', NOW()),
(2, 'anotheruser@example.com', 'securepass', NOW())
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "products" ("id", "name", "price", "stock", "version") VALUES
(1, 'Laptop', 999.99, 10, 0),
(2, 'Smartphone', 499.99, 20, 0),
(3, 'Headphones', 99.99, 50, 0),
(4, 'Mouse', 29.99, 100, 0),
(5, 'Out of Stock Item', 19.99, 0, 0)
ON CONFLICT ("id") DO NOTHING;

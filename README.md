# ACID-Compliant E-commerce Order Processing API

A robust, transactional e-commerce order processing API built with Node.js, Express, TypeScript, Prisma, and PostgreSQL. This system ensures ACID properties for critical operations like creating and canceling orders, manages concurrency using optimistic locking, and runs in a fully containerized Docker environment.

## 🌟 Features

- **ACID Transactions**: Order creation and cancellation are atomic operations
- **Optimistic Locking**: Handles concurrent stock updates using version fields
- **Idempotent Operations**: Order cancellation can be safely retried
- **Automatic Database Seeding**: Pre-populated test data on startup
- **Health Monitoring**: Built-in health check endpoint
- **Dockerized**: Fully containerized for easy deployment

## 🚀 Quick Start

### Prerequisites

- Docker Desktop (must be running)
- Docker Compose

### Running the Application

1. **Clone the repository** (if applicable)

2. **Copy environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   The default configuration uses:
   - API Port: `8085`
   - Database Port: `5435` (external), `5432` (internal)

3. **Start the services**:
   ```bash
   docker-compose up --build -d
   ```

4. **Wait for services to be healthy** (about 10-15 seconds)

5. **Verify the application**:
   ```bash
   curl http://localhost:8085/health
   ```
   
   Expected response:
   ```json
   {
     "status": "ok",
     "db": "healthy"
   }
   ```

## 📋 API Endpoints

### Health Check
```bash
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "db": "healthy"
}
```

---

### List Products
```bash
GET /api/products
```

**Response:**
```json
[
  {
    "id": 1,
    "name": "Laptop",
    "price": 999.99,
    "stock": 10
  },
  {
    "id": 2,
    "name": "Smartphone",
    "price": 499.99,
    "stock": 20
  }
]
```

---

### Create Order (Transactional)
```bash
POST /api/orders
Content-Type: application/json

{
  "userId": 1,
  "items": [
    {
      "productId": 1,
      "quantity": 2
    }
  ]
}
```

**Success Response (201):**
```json
{
  "orderId": 1,
  "status": "processing",
  "totalAmount": 1999.98
}
```

**Error Response (400) - Insufficient Stock:**
```json
{
  "error": "Insufficient stock for product Laptop"
}
```

---

### Get Order Details
```bash
GET /api/orders/:id
```

**Response (200):**
```json
{
  "orderId": 1,
  "status": "processing",
  "totalAmount": 1999.98,
  "createdAt": "2026-01-31T05:15:30.000Z",
  "user": {
    "id": 1,
    "email": "testuser@example.com"
  },
  "items": [
    {
      "productId": 1,
      "productName": "Laptop",
      "quantity": 2,
      "price": 999.99
    }
  ]
}
```

---

### Cancel Order (Transactional & Idempotent)
```bash
PUT /api/orders/:id/cancel
```

**Response (200):**
```json
{
  "orderId": 1,
  "status": "cancelled"
}
```

Calling this endpoint multiple times for the same order will return the same response without further database changes (idempotency).

---

## 🧪 Testing & Verification

### Manual Testing with PowerShell

```powershell
# 1. Health Check
Invoke-WebRequest -Uri http://localhost:8085/health | Select-Object -Expand Content

# 2. List Products
Invoke-WebRequest -Uri http://localhost:8085/api/products | Select-Object -Expand Content

# 3. Create Order
$body = @{
    userId = 1
    items = @(
        @{
            productId = 1
            quantity = 2
        }
    )
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri http://localhost:8085/api/orders `
    -Method POST `
    -ContentType "application/json" `
    -Body $body

$response.Content

# 4. Get Order Details (replace :id with actual order ID from previous response)
Invoke-WebRequest -Uri http://localhost:8085/api/orders/1 | Select-Object -Expand Content

# 5. Cancel Order
Invoke-WebRequest -Uri http://localhost:8085/api/orders/1/cancel `
    -Method PUT | Select-Object -Expand Content

# 6. Verify Stock Restored
Invoke-WebRequest -Uri http://localhost:8085/api/products | Select-Object -Expand Content
```

### Testing Transaction Rollback

Attempt to order a product with insufficient stock:

```powershell
$body = @{
    userId = 1
    items = @(
        @{
            productId = 5  # Out of Stock Item
            quantity = 1
        }
    )
} | ConvertTo-Json

Invoke-WebRequest -Uri http://localhost:8085/api/orders `
    -Method POST `
    -ContentType "application/json" `
    -Body $body
```

Expected: 400 error with message about insufficient stock. No order should be created in the database.

### Testing Idempotency

Cancel the same order twice:

```powershell
# First cancellation
Invoke-WebRequest -Uri http://localhost:8085/api/orders/1/cancel -Method PUT

# Second cancellation (should return same result)
Invoke-WebRequest -Uri http://localhost:8085/api/orders/1/cancel -Method PUT
```

Both should return 200 with status "cancelled". Stock should only be restored once.

---

## 🏗️ Architecture

### Technology Stack

- **Runtime**: Node.js 20
- **Framework**: Express.js
- **Language**: TypeScript
- **ORM**: Prisma
- **Database**: PostgreSQL 13
- **Containerization**: Docker & Docker Compose

### Database Schema

```
┌──────────┐       ┌──────────────┐       ┌──────────┐
│  Users   │       │    Orders    │       │ Payments │
├──────────┤       ├──────────────┤       ├──────────┤
│ id       │◄──────┤ userId       │       │ orderId  │
│ email    │       │ status       │──────►│ amount   │
│ password │       │ totalAmount  │       │ status   │
└──────────┘       │ createdAt    │       └──────────┘
                   └──────────────┘
                          │
                          │
                   ┌──────▼───────┐       ┌──────────┐
                   │ OrderItems   │       │ Products │
                   ├──────────────┤       ├──────────┤
                   │ orderId      │       │ id       │
                   │ productId    │──────►│ name     │
                   │ quantity     │       │ price    │
                   │ price        │       │ stock    │
                   └──────────────┘       │ version  │ ◄── Optimistic Lock
                                          └──────────┘
```

### Seeded Test Data

**Users:**
- ID: 1, Email: testuser@example.com
- ID: 2, Email: anotheruser@example.com

**Products:**
- ID: 1, Laptop, $999.99, Stock: 10
- ID: 2, Smartphone, $499.99, Stock: 20
- ID: 3, Headphones, $99.99, Stock: 50
- ID: 4, Mouse, $29.99, Stock: 100
- ID: 5, Out of Stock Item, $19.99, Stock: 0

---

## 🔒 ACID Compliance

### Atomicity
All operations within an order transaction (stock reduction, order creation, payment recording) succeed or fail as a unit. Partial state is never committed.

### Consistency
Database constraints and checks ensure valid states:
- Stock cannot be negative (via optimistic locking check)
- Foreign key relationships are enforced
- All required fields are validated

### Isolation
Concurrent transactions are isolated using optimistic locking on the `products.version` field. If two transactions attempt to modify the same product simultaneously, one will fail and must retry.

### Durability
Once an order is committed, it persists even if the application crashes. PostgreSQL ensures write-ahead logging.

---

## 🔧 Development

### Local Development (without Docker)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Generate Prisma Client**:
   ```bash
   npx prisma generate
   ```

3. **Set up local PostgreSQL** and update `.env`

4. **Run migrations**:
   ```bash
   npx prisma migrate dev
   ```

5. **Start development server**:
   ```bash
   npm run dev
   ```

### Project Structure

```
.
├── src/
│   ├── app.ts                    # Express application setup
│   ├── routes.ts                 # Route definitions
│   ├── prisma.ts                 # Prisma client singleton
│   ├── controllers/
│   │   ├── orderController.ts    # Order HTTP handlers
│   │   └── productController.ts  # Product HTTP handlers
│   └── services/
│       └── orderService.ts       # Business logic & transactions
├── prisma/
│   └── schema.prisma             # Database schema
├── db/
│   └── seeds/
│       ├── 00_schema.sql         # DDL for tables
│       └── 01_seed.sql           # Initial data
├── docker-compose.yml            # Container orchestration
├── Dockerfile                    # Application container
├── package.json
├── tsconfig.json
├── .env.example
└── submission.json               # Test data configuration
```

---

## 📊 Submission Configuration

The `submission.json` file contains test data IDs for automated verification:

```json
{
  "testUser": {
    "id": 1,
    "email": "testuser@example.com"
  },
  "testProducts": {
    "inStockProductId": 1,
    "outOfStockProductId": 5
  }
}
```

---

## 🐳 Docker Configuration

### Ports
- **Application**: 8085 (external) → 8085 (internal)
- **Database**: 5435 (external) → 5432 (internal)

### Services
- **app**: Node.js application (built from Dockerfile)
- **db**: PostgreSQL 13 with automatic seeding

### Health Checks
Both services include health checks to ensure proper startup sequencing.

---

## 🛑 Stopping the Application

```bash
docker-compose down
```

To remove volumes as well:
```bash
docker-compose down -v
```

---

## 📝 Logs

View application logs:
```bash
docker-compose logs app
```

View database logs:
```bash
docker-compose logs db
```

Follow logs in real-time:
```bash
docker-compose logs -f
```

---

## ✅ Verification Checklist

- [x] Health endpoint returns 200 OK
- [x] Database connectivity confirmed
- [x] Products endpoint lists 5 seeded products
- [x] Order creation decrements stock atomically
- [x] Order creation fails with insufficient stock (rollback verified)
- [x] Order details endpoint returns complete information
- [x] Order cancellation restores stock
- [x] Order cancellation is idempotent
- [x] Optimistic locking prevents race conditions
- [x] All services run in Docker containers
- [x] Database automatically seeded on startup

---

## 🤝 Support

For issues or questions, please check the logs using the commands above or review the implementation details in the source code.

---

## 📄 License

ISC

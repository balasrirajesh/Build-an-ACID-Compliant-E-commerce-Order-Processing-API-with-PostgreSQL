# ACID-Compliant E-Commerce Order Processing API

A robust, transactional e-commerce order processing API built with Node.js, Express, and PostgreSQL. This system ensures data consistency and integrity through ACID-compliant database transactions, optimistic locking for concurrency control, and comprehensive error handling.

## 🚀 Features

- **ACID Transaction Management**: All critical operations (order creation, inventory updates, payment processing) are wrapped in database transactions to ensure atomicity, consistency, isolation, and durability
- **Optimistic Locking**: Prevents race conditions during concurrent inventory updates using version-based conflict detection
- **RESTful API**: Clean, intuitive endpoints for product listing, order management, and health monitoring
- **Docker Support**: Fully containerized application with Docker Compose for easy deployment
- **Database Seeding**: Pre-configured test data for immediate development and testing
- **Type Safety**: Written in TypeScript with Prisma ORM for end-to-end type safety
- **Security Best Practices**: Helmet.js for HTTP headers, CORS configuration, and morgan logging

## 🛠️ Technology Stack

| Component | Technology |
|-----------|-----------|
| **Runtime** | Node.js |
| **Framework** | Express.js |
| **Language** | TypeScript |
| **Database** | PostgreSQL 13 |
| **ORM** | Prisma |
| **Container** | Docker & Docker Compose |
| **Security** | Helmet.js, CORS |
| **Logging** | Morgan |

## 📋 Prerequisites

Before running this application, ensure you have the following installed:

- **Node.js** (v16 or higher)
- **npm** (v8 or higher)
- **Docker** (v20 or higher)
- **Docker Compose** (v2 or higher)

## 🔧 Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd ACID-Compliant\ E-commerce
```

### 2. Configure Environment Variables

Create a `.env` file in the project root (use `.env.example` as template):

```bash
cp .env.example .env
```

Default configuration:
```env
API_PORT=8085
DATABASE_URL="postgresql://user:password@db:5432/ecommerce?schema=public"
DB_USER=user
DB_PASSWORD=password
DB_NAME=ecommerce
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Generate Prisma Client

```bash
npm run generate
```

## 🐳 Running with Docker (Recommended)

### Start All Services

```bash
docker-compose up -d --build
```

This command will:
- Build the Node.js application image
- Start PostgreSQL database container
- Run database migrations and seed data
- Start the API server on port 8085

### Verify Services

```bash
# Check container status
docker ps

# Test health endpoint
curl http://localhost:8085/health
```

Expected response:
```json
{"status":"ok","db":"healthy"}
```

### Stop Services

```bash
docker-compose down
```

## 💻 Running Locally (Development)

### 1. Start PostgreSQL

Ensure PostgreSQL is running locally or update `DATABASE_URL` in `.env` to point to your database instance.

### 2. Run Migrations

```bash
npm run migrate
```

### 3. Start Development Server

```bash
npm run dev
```

### 4. Build for Production

```bash
npm run build
npm start
```

## 📡 API Endpoints

### Health Check

```http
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

### Get All Products

```http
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
    "name": "Mouse",
    "price": 29.99,
    "stock": 50
  }
]
```

---

### Create Order

```http
POST /api/orders
Content-Type: application/json
```

**Request Body:**
```json
{
  "userId": 1,
  "items": [
    {
      "productId": 1,
      "quantity": 2
    },
    {
      "productId": 2,
      "quantity": 1
    }
  ]
}
```

**Success Response (201):**
```json
{
  "orderId": 123,
  "status": "pending",
  "totalAmount": 2029.97
}
```

**Error Responses:**

| Status Code | Scenario |
|-------------|----------|
| `400` | Invalid request body, insufficient stock, or product not found |
| `409` | Concurrency conflict (optimistic locking detected simultaneous updates) |
| `500` | Internal server error |

---

### Get Order Details

```http
GET /api/orders/:id
```

**Response:**
```json
{
  "orderId": 123,
  "status": "pending",
  "totalAmount": 2029.97,
  "createdAt": "2026-01-30T16:30:00.000Z",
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
    },
    {
      "productId": 2,
      "productName": "Mouse",
      "quantity": 1,
      "price": 29.99
    }
  ]
}
```

---

### Cancel Order

```http
PUT /api/orders/:id/cancel
```

**Response:**
```json
{
  "orderId": 123,
  "status": "cancelled"
}
```

**Error Responses:**

| Status Code | Scenario |
|-------------|----------|
| `400` | Order not found or cannot be cancelled (wrong status) |
| `500` | Internal server error |

## 🗄️ Database Schema

### Tables

#### **users**
| Column | Type | Constraints |
|--------|------|-------------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT |
| email | VARCHAR | UNIQUE, NOT NULL |
| password | VARCHAR | NOT NULL |
| created_at | TIMESTAMP | DEFAULT NOW() |

#### **products**
| Column | Type | Constraints |
|--------|------|-------------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT |
| name | VARCHAR | NOT NULL |
| price | DECIMAL(10,2) | NOT NULL |
| stock | INT | NOT NULL |
| version | INT | DEFAULT 0 (for optimistic locking) |

#### **orders**
| Column | Type | Constraints |
|--------|------|-------------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT |
| user_id | INT | FOREIGN KEY → users(id) |
| status | VARCHAR | NOT NULL |
| total_amount | DECIMAL(10,2) | NOT NULL |
| created_at | TIMESTAMP | DEFAULT NOW() |

#### **order_items**
| Column | Type | Constraints |
|--------|------|-------------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT |
| order_id | INT | FOREIGN KEY → orders(id) |
| product_id | INT | FOREIGN KEY → products(id) |
| quantity | INT | NOT NULL |
| price | DECIMAL(10,2) | NOT NULL (snapshot price) |

#### **payments**
| Column | Type | Constraints |
|--------|------|-------------|
| id | INT | PRIMARY KEY, AUTO_INCREMENT |
| order_id | INT | FOREIGN KEY → orders(id) |
| amount | DECIMAL(10,2) | NOT NULL |
| status | VARCHAR | NOT NULL ('succeeded', 'failed') |
| created_at | TIMESTAMP | DEFAULT NOW() |

## 🔐 ACID Compliance & Transaction Management

### Transaction Guarantees

This API implements ACID properties through Prisma's transaction API:

1. **Atomicity**: Order creation, inventory updates, and payment processing execute as a single unit - either all succeed or all rollback
2. **Consistency**: Database constraints and validation rules ensure data integrity at all times
3. **Isolation**: Optimistic locking prevents lost updates during concurrent inventory modifications
4. **Durability**: PostgreSQL's WAL (Write-Ahead Logging) ensures committed transactions survive system failures

### Optimistic Locking Strategy

The system uses a `version` field on the `products` table to detect concurrent modifications:

```typescript
// Simplified example from orderService.ts
const product = await prisma.product.findUnique({ where: { id: productId } });

// Update with version check
const updated = await prisma.product.updateMany({
  where: { 
    id: productId, 
    version: product.version  // Only update if version matches
  },
  data: { 
    stock: newStock,
    version: { increment: 1 }  // Increment version on update
  }
});

if (updated.count === 0) {
  throw new Error('Concurrency conflict detected');
}
```

## 📁 Project Structure

```
ACID-Compliant E-commerce/
├── src/
│   ├── app.ts                    # Express application setup
│   ├── routes.ts                 # API route definitions
│   ├── prisma.ts                 # Prisma client instance
│   ├── controllers/
│   │   ├── productController.ts  # Product endpoint handlers
│   │   └── orderController.ts    # Order endpoint handlers
│   └── services/
│       └── orderService.ts       # Business logic & transactions
├── prisma/
│   └── schema.prisma             # Database schema definition
├── db/
│   └── seeds/
│       ├── 00_schema.sql         # Database initialization
│       └── 01_seed.sql           # Test data
├── docker-compose.yml            # Container orchestration
├── Dockerfile                    # Application image definition
├── package.json                  # Dependencies & scripts
├── tsconfig.json                 # TypeScript configuration
├── .env.example                  # Environment template
└── README.md                     # This file
```

## 🧪 Testing the API

### Using cURL

```bash
# Get products
curl http://localhost:8085/api/products

# Create an order
curl -X POST http://localhost:8085/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "items": [
      {"productId": 1, "quantity": 1}
    ]
  }'

# Get order details
curl http://localhost:8085/api/orders/1

# Cancel order
curl -X PUT http://localhost:8085/api/orders/1/cancel
```

### Using the Provided Test Data

The database is seeded with:
- **User**: `testuser@example.com` (ID: 1)
- **Products**: 
  - Laptop (ID: 1, stock: 10)
  - Mouse (ID: 2, stock: 50)
  - Keyboard (ID: 3, stock: 30)
  - Monitor (ID: 4, stock: 15)
  - Headphones (ID: 5, stock: 0) - Out of stock

See `submission.json` for test fixture IDs.

## 🛡️ Error Handling

The API provides clear error responses with appropriate HTTP status codes:

| Code | Description |
|------|-------------|
| `200` | Success (GET requests) |
| `201` | Resource created successfully |
| `400` | Bad request (validation errors, insufficient stock) |
| `404` | Resource not found |
| `409` | Conflict (optimistic locking detected concurrent update) |
| `500` | Internal server error |
| `503` | Service unavailable (database connection issues) |

## 📝 Development Scripts

| Command | Description |
|---------|-------------|
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Run production build |
| `npm run dev` | Start development server with hot reload |
| `npm run migrate` | Run Prisma migrations |
| `npm run generate` | Generate Prisma client types |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the ISC License.

## 🙏 Acknowledgments

- Built with [Prisma](https://www.prisma.io/) for type-safe database access
- Uses [Express.js](https://expressjs.com/) for the web framework
- Containerized with [Docker](https://www.docker.com/)

---

**Built with ❤️ for demonstrating ACID-compliant transaction management in modern web applications**

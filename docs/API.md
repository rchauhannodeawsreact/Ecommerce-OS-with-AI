# Meenakshi AI Commerce API Reference

REST API for the Meenakshi AI Commerce ecommerce application.

## Configuration

Set the API base URL to:

```text
http://localhost:5000/api
```

For Wasmer, use the deployed API URL, including `/api`:

```text
https://shopai-api-<namespace>.wasmer.app/api
```

The frontend reads this value from `VITE_API_URL`. Requests and responses use JSON unless noted otherwise.

Configure the API CORS allowlist with `CLIENT_URL`. If more than one frontend origin is required, use comma-separated `CLIENT_URLS`; origins are normalized to ignore a trailing slash. In development, `localhost` and `127.0.0.1` origins on any port are accepted so Vite can fall back from port `5173` when it is occupied.

## Authentication

Registering or logging in returns a JWT. Send it on protected requests:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

Roles are `buyer`, `seller`, and `admin`. Seller endpoints accept both `seller` and `admin` users. The API does not use cookies for authentication.

## Common responses

Successful responses use the status codes listed below. Errors generally use this shape:

```json
{ "message": "Description of the error" }
```

The API may return `400` for invalid input, `401` for a missing or invalid token, `403` for insufficient permissions, `404` when a resource is missing, and `500` for an unexpected server or dependency error.

## Health

### `GET /health`

Public deployment and liveness check.

**Response `200`**

```json
{
  "status": "ok",
  "message": "Meenakshi AI Commerce API is running",
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

## Authentication endpoints

### `POST /auth/register`

Create a buyer or seller account. `role` is treated as `seller` only when its value is exactly `seller`; all other values create a buyer.

**Body**

```json
{
  "name": "Asha Kumar",
  "email": "asha@example.com",
  "password": "secret123",
  "role": "buyer",
  "storeName": "Asha's Store"
}
```

`storeName` is used only for sellers. **Response `201`** returns `_id`, `name`, `email`, `role`, `storeName`, and `token`.

### `POST /auth/login`

**Body**

```json
{ "email": "asha@example.com", "password": "secret123" }
```

**Response `200`** returns the user summary and `token`.

### `GET /auth/me` 🔒

Return the authenticated user, excluding the password.

### `PUT /auth/profile` 🔒

Update the authenticated user. Supported fields are `name`, `email`, `phone`, `storeName`, `storeDescription`, `address`, and `password`. `address` can contain `street`, `city`, `state`, `zipCode`, and `country`.

**Response `200`** returns the updated user summary and a refreshed `token`.

## Product endpoints

### `GET /products`

List active products. Supported query parameters:

| Parameter | Description |
| --- | --- |
| `page` | 1-based page number; default `1` |
| `limit` | Results per page; default `12` |
| `keyword` | Full-text search across name, description, and tags |
| `category` | Exact category filter |
| `minPrice` | Minimum price, inclusive |
| `maxPrice` | Maximum price, inclusive |
| `sort` | `price_asc` or `price_desc`; default is newest first |

**Response `200`**

```json
{
  "products": [],
  "page": 1,
  "pages": 3,
  "total": 27
}
```

Valid categories are `Electronics`, `Fashion`, `Home & Living`, `Beauty`, `Sports`, `Books`, `Toys`, `Food`, and `Other`.

### `GET /products/:id`

Return one product, including seller name/store details. **Response `200`** returns the product document.

### `POST /products` 🔒 Seller

Create a product. Required fields are `name`, `description`, `price`, `category`, and `stock`.

**Body**

```json
{
  "name": "Wireless Headphones",
  "description": "Noise-cancelling over-ear headphones",
  "price": 99.99,
  "discountPrice": 79.99,
  "category": "Electronics",
  "brand": "Acme",
  "stock": 25,
  "tags": ["audio", "wireless"],
  "images": [{ "url": "https://cdn.example.com/headphones.jpg" }],
  "useAI": false
}
```

`useAI: true` can generate a short description and tags when AI is configured. **Response `201`** returns the created product.

### `GET /products/seller/my` 🔒 Seller

Return products owned by the authenticated seller. **Response `200`** returns an array of products.

### `POST /products/ai/generate-description` 🔒 Seller

Generate a product description using the configured AI provider.

**Body**

```json
{
  "name": "Wireless Headphones",
  "category": "Electronics",
  "brand": "Acme",
  "features": ["Bluetooth 5", "30-hour battery"]
}
```

`name` is required. **Response `200`**: `{ "description": "..." }`.

### `PUT /products/:id` 🔒 Owner/admin

Update any supplied product field from: `name`, `description`, `price`, `discountPrice`, `category`, `brand`, `stock`, `tags`, `images`, `status`, and `isFeatured`. **Response `200`** returns the updated product.

### `DELETE /products/:id` 🔒 Owner/admin

Delete a product. **Response `200`**: `{ "message": "Product removed" }`.

### `POST /products/:id/reviews` 🔒

Add one review per user.

**Body**

```json
{ "rating": 5, "comment": "Excellent quality" }
```

`rating` must be between `1` and `5`. **Response `201`**: `{ "message": "Review added" }`.

## Order endpoints

### `POST /orders` 🔒

Create an order and decrement product stock. `orderItems` must contain at least one item, and each item must include `product`, `name`, `price`, and `quantity`.

**Body**

```json
{
  "orderItems": [
    {
      "product": "507f1f77bcf86cd799439011",
      "name": "Wireless Headphones",
      "image": "https://cdn.example.com/headphones.jpg",
      "price": 79.99,
      "quantity": 1,
      "seller": "507f191e810c19729de860ea"
    }
  ],
  "shippingAddress": {
    "fullName": "Asha Kumar",
    "address": "1 Main Street",
    "city": "Bengaluru",
    "postalCode": "560001",
    "country": "India",
    "phone": "+91-9000000000"
  },
  "paymentMethod": "cod",
  "itemsPrice": 79.99,
  "shippingPrice": 0,
  "taxPrice": 6.4,
  "totalPrice": 86.39
}
```

`paymentMethod` is one of `stripe`, `cod`, or `paypal`. **Response `201`** returns the created order.

### `GET /orders/myorders` 🔒

Return the authenticated buyer's orders, newest first. **Response `200`** returns an array.

### `GET /orders/seller` 🔒 Seller

Return orders containing products belonging to the authenticated seller. **Response `200`** returns an array.

### `GET /orders/:id` 🔒 Owner/admin

Return one order. A buyer can access only their own order; admins can access any order. **Response `200`** returns the order.

### `PUT /orders/:id/pay` 🔒

Mark an order as paid and set its status to `processing`.

**Body**

```json
{
  "id": "payment-provider-id",
  "status": "COMPLETED",
  "update_time": "2026-01-01T00:00:00Z",
  "email_address": "asha@example.com"
}
```

**Response `200`** returns the updated order.

## AI endpoints

### `POST /ai/chat`

Send messages to the shopping assistant. `messages` must be a non-empty array of `{ "role": "user|assistant|system", "content": "..." }` objects. `productId` is optional and adds product context.

**Body**

```json
{
  "messages": [
    { "role": "user", "content": "Which headphones are best for travel?" }
  ],
  "productId": "507f1f77bcf86cd799439011"
}
```

**Response `200`**: `{ "reply": "..." }`.

### `GET /ai/recommendations/:productId`

Return products recommended for a product. The response includes `source: "ai"` when the AI provider returns recommendations, or `source: "category"` when the category fallback is used.

**Response `200`**

```json
{ "products": [], "source": "ai" }
```

## Local verification

From the repository root:

```bash
npm run deploy
```

Check the running API directly:

```bash
curl http://localhost:5000/api/health
```

The API requires `MONGODB_URI` and `JWT_SECRET`. AI endpoints additionally require `OPENAI_API_KEY`, compatible AI configuration, or `AI_DEMO_MODE=true` where supported. See [`backend/.env.example`](../backend/.env.example) for the complete environment variable list.

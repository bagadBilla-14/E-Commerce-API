# E-Commerce API

A REST API for an online store, built with **Node.js, Express and MongoDB**. Users can sign up, browse and search products, manage a cart and pay through **Stripe Checkout**. Admins manage products and orders. A small plain HTML/CSS/JS storefront in `public/` is served by the same Express app.

## Project-URL: [->](https://roadmap.sh/projects/ecommerce-api)

## Features

- Signup and login with **JWT** authentication and **bcrypt** password hashing
- Role-based access: normal users and admins (admin-only routes are protected by middleware)
- Product catalogue with search, category filter, price range and pagination
- Admin product management: create, update, hide (soft delete) and restock
- Shopping cart stored in the user document (add, view with totals, remove one at a time)
- Checkout with **Stripe Checkout** (hosted payment page, test mode)
- **Stripe webhook** that confirms payment, marks the order paid, reduces stock and clears the cart
- Orders with a price snapshot, so later product edits never change past orders
- Order history for users, and order management with status transitions for admins
- Request validation with **Zod**, a central error handler and JSON 404s

## Tech stack

| Area | Tools |
|---|---|
| Runtime and framework | Node.js, Express 5 |
| Database | MongoDB with Mongoose |
| Auth | jsonwebtoken, bcrypt |
| Payments | Stripe (Checkout Sessions and webhooks) |
| Validation | Zod |
| Frontend | HTML, CSS and vanilla JavaScript served from `public/` |

## Project structure

```
.
├── server.js              # app setup, middleware, route mounting
├── db/                    # MongoDB connection
├── models/                # User (with embedded cart), Product, Order
├── controllers/           # auth, products, cart, orders, webhook logic
├── routes/                # URL definitions and middleware chains
├── middleware/            # auth (protect, adminOnly), validate, error handling
├── validators/            # Zod schemas
├── public/                # storefront (HTML, CSS, JS)
├── .env                   # secrets (never committed)
└── .env.example           # the variable names you need
```

## Getting started

### 1. Prerequisites

- Node.js 18 or newer
- A MongoDB database (local, or a free MongoDB Atlas cluster)
- A free [Stripe](https://stripe.com) account, used in **test mode**
- The [Stripe CLI](https://docs.stripe.com/stripe-cli) to forward webhooks to your machine

### 2. Install

```bash
git clone <your-repo-url>
cd <your-repo-folder>
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root (use `.env.example` as a template):

```
PORT=3000
MONGO_URI=mongodb://localhost:27017/ecommerce
JWT_SECRET=use-a-long-random-string
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
CLIENT_URL=http://localhost:3000
CURRENCY=usd
```

| Variable | Purpose |
|---|---|
| `PORT` | Port the server listens on |
| `MONGO_URI` | MongoDB connection string (use the variable name your `db/` file reads) |
| `JWT_SECRET` | Secret used to sign tokens. Make it long and random |
| `STRIPE_SECRET_KEY` | Secret key from the Stripe dashboard (test mode) |
| `STRIPE_WEBHOOK_SECRET` | Signing secret printed by `stripe listen` |
| `CLIENT_URL` | Base URL Stripe redirects to after payment (`/success` and `/cancel`) |
| `CURRENCY` | Three-letter currency code, for example `usd` |

> Never commit `.env`. Make sure `.gitignore` contains at least `node_modules` and `.env`.

### 4. Run the server

```bash
npm run dev     # with nodemon
# or
node server.js
```

Open `http://localhost:3000` for the storefront, or call the API at `http://localhost:3000/api`.

### 5. Forward Stripe webhooks (needed for payments to complete)

In a second terminal:

```bash
stripe login
stripe listen --events "checkout.session.completed,checkout.session.expired" --forward-to localhost:3000/api/webhooks/stripe
```

Notes:
- Keep the event list in **quotes** on Windows PowerShell, otherwise the comma breaks it.
- `listen` prints a `whsec_...` secret. Put it in `.env` as `STRIPE_WEBHOOK_SECRET` and restart the server.
- Without this step, orders stay `pending` after payment.

### 6. Create the first admin

Signup never creates admins. Sign up normally, then open the user document in MongoDB (Compass or the shell) and set `isAdmin` to `true`. Log in again to continue.

### 7. Add some products

As the admin, call `POST /api/products` with a body like:

```json
{
  "name": "Wireless Mouse",
  "description": "Ergonomic wireless mouse",
  "category": "electronics",
  "price": 7990,
  "stock": 25
}
```

**Prices are whole numbers in the smallest currency unit** (cents for USD), so `7990` means $79.90. Stock must also be a whole number.

## API reference

All request and response bodies are JSON. Protected routes need the header `Authorization: Bearer <token>`.

### Auth

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | Public | Create an account. Returns a token |
| POST | `/api/auth/login` | Public | Log in. Returns a token |
| GET | `/api/auth/me` | User | Current user |

### Products

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/api/products` | Public | List active products. Query: `search`, `category`, `minPrice`, `maxPrice`, `page`, `limit` |
| GET | `/api/products/:id` | Public | One active product |
| GET | `/api/products/admin/all` | Admin | All products, including hidden. Extra query: `isActive=true|false` |
| GET | `/api/products/admin/:id` | Admin | Any product, hidden or not |
| POST | `/api/products` | Admin | Create a product |
| PUT | `/api/products/:id` | Admin | Update fields (including `isActive` and `stock`) |
| DELETE | `/api/products/:id` | Admin | Hide a product (soft delete) |

### Cart

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/api/cart` | User | Cart items with line totals, cart total and stock warnings |
| POST | `/api/cart` | User | Add a product. Body: `{ "productId": "...", "quantity": 1 }` (`quantity` optional) |
| DELETE | `/api/cart/:productId` | User | Reduce that item's quantity by one. Removes it at zero |

Adding an item already in the cart returns `409`. Requesting more than the available stock returns `400`.

### Orders

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/orders/checkout` | User | Create a pending order and a Stripe Checkout session. Returns `{ orderId, url }` |
| GET | `/api/orders` | User | My orders, newest first. Query: `status`, `page`, `limit` |
| GET | `/api/orders/:id` | User | One of my orders (other users' orders return 404) |
| GET | `/api/orders/admin/all` | Admin | All orders. Query: `status`, `user`, `page`, `limit` |
| GET | `/api/orders/admin/:id` | Admin | Any order, with buyer name and email |
| PUT | `/api/orders/admin/:id/status` | Admin | Move an order forward. Body: `{ "status": "shipped" }` |

Allowed admin transitions: `paid` to `shipped`, and `shipped` to `delivered`. Anything else returns `400`.

### Webhook

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/webhooks/stripe` | Stripe only | Verified with the Stripe signature. Not meant to be called manually |

## How payment works

1. The user adds items to the cart and calls `POST /api/orders/checkout`.
2. The server re-checks stock, **copies each item's name and price into a new `pending` order** and creates a Stripe Checkout session. Amounts always come from the database, never from the client.
3. The user pays on Stripe's hosted page and is redirected to `/success` (or `/cancel`).
4. Stripe calls the webhook. After verifying the signature, the server:
   - marks the order `paid` using an atomic `pending` to `paid` update, so a repeated event can't be processed twice,
   - reduces stock with a conditional atomic update (`stock >= quantity`),
   - clears the user's cart.
5. If the session expires unpaid, the order becomes `cancelled`.

Stock is reduced only on successful payment, so abandoned checkouts never lock up inventory.

Test card: `4242 4242 4242 4242` with any future expiry date and any CVC.

### Order statuses

`pending` then `paid` then `shipped` then `delivered`, or `cancelled` if the payment never completes.

## Data model

- **User**: `username`, `email` (unique), `password` (hashed, hidden from queries), `isAdmin` (default `false`), `cart` (array of `{ product, quantity }`)
- **Product**: `name`, `description`, `category`, `price` (integer, smallest unit), `stock` (integer), `isActive`, timestamps
- **Order**: `user`, `items` (array of `{ product, name, price, quantity }` snapshots), `totalAmount`, `status`, `stripeSessionId`, `paidAt`, timestamps

## Storefront pages

Served from `public/` by Express:

| Page | Purpose |
|---|---|
| `/` | Home with product grid, search and category filter |
| `/auth` | Login and signup |
| `/cart` | Cart with order summary |
| `/checkout` | Review items and pay with Stripe |
| `/success` | Order summary after payment (waits for the webhook) |
| `/cancel` | Shown if payment is cancelled |
| `/orders` and `/order?id=...` | Order history and order summary |

## Testing with Postman

1. Sign up and log in, then copy the token into the Authorization tab (Bearer Token).
2. Make your user an admin in the database (see step 6 above) and log in again.
3. Create products, add them to the cart as a normal user, call checkout, open the returned URL and pay with the test card.
4. With the Stripe CLI running, confirm that the order becomes `paid`, stock goes down and the cart is empty.
5. As admin, move the order to `shipped` and then `delivered`.

## Security notes

- Passwords are hashed with bcrypt and never returned by the API.
- Signup ignores any `isAdmin` value in the request.
- Admin routes check the role on every request, using the user loaded from the database.
- Users can only read their own orders. Other users' order IDs return `404`.
- The webhook rejects any request without a valid Stripe signature.
- Inputs are type-checked with Zod, which also blocks query-operator injection such as `{"email": {"$gt": ""}}`.

## Known limitations and future improvements

- **Oversell case:** if payment succeeds but the stock ran out in the meantime, the problem is logged but there is no automatic refund. A stock reservation step or an automatic refund would fix this.
- Adding more of an item already in the cart is not supported yet (a `PATCH` route for quantity would add it).
- No product images, a seed script for the first admin, or email notifications yet.
- Rate limiting, `helmet` and a stricter CORS policy are good next steps for production.
- Admin screens in the storefront (managing products and orders from the browser).

## How the project was built

1. **Plan the data model**: users with an embedded cart, products, orders.
2. **Project setup**: Express server, MongoDB connection, folder structure, environment variables.
3. **Authentication**: user model, bcrypt hashing, signup and login, JWT middleware.
4. **Products**: model, public listing and search, product detail.
5. **Admin**: `adminOnly` middleware, create, update and soft-delete routes, admin-only listing.
6. **Cart**: add, remove one, and view with live prices and totals.
7. **Checkout**: order model with price snapshots, Stripe Checkout session creation.
8. **Webhook**: signature verification, atomic order claim, stock reduction, cart clearing, tested with the Stripe CLI.
9. **Orders**: user order history, admin order list and status transitions.
10. **Polish**: Zod validation, central error handling, security hardening, README.
11. **Storefront**: plain HTML, CSS and JS pages served by Express.

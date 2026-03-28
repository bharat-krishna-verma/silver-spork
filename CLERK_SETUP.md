# Clerk Authentication Setup Guide

Complete guide for integrating Clerk authentication into your CI/CD Dashboard.

## Prerequisites

- Node.js 18+ installed
- PostgreSQL database running
- Clerk account (sign up at https://clerk.com)

## Step 1: Create Clerk Application

1. Go to https://dashboard.clerk.com
2. Click **"Create Application"**
3. Choose authentication methods (Email, Google, GitHub, etc.)
4. Copy your API keys

## Step 2: Configure Environment Variables

### Frontend (.env.local)

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_xxxxx
VITE_API_BASE_URL=http://localhost:3000/api
```

### Backend (.env)

```env
CLERK_SECRET_KEY=sk_test_xxxxx
CLERK_PUBLISHABLE_KEY=pk_test_xxxxx
CLERK_WEBHOOK_SECRET=whsec_xxxxx

DATABASE_URL=postgresql://username:password@localhost:5432/cicd_dashboard
DB_HOST=localhost
DB_PORT=5432
DB_NAME=cicd_dashboard
DB_USER=postgres
DB_PASSWORD=your_password

PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

## Step 3: Set Up Database

Run the SQL schema to create the users table:

```bash
psql -U postgres -d cicd_dashboard -f backend/src/models/user.model.ts
```

Or manually execute:

```sql
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  clerk_id VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  avatar_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_clerk_id ON users(clerk_id);
CREATE INDEX idx_users_email ON users(email);
```

## Step 4: Configure Clerk Webhooks

### 4.1 Expose Your Local Server (Development)

Use a tool like ngrok to expose your local backend:

```bash
ngrok http 3000
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)

### 4.2 Add Webhook Endpoint in Clerk

1. Go to **Clerk Dashboard** → **Webhooks**
2. Click **"Add Endpoint"**
3. Enter URL: `https://your-domain.com/api/webhooks/clerk`
4. Subscribe to events:
   - `user.created`
   - `user.updated`
   - `user.deleted`
5. Copy the **Signing Secret** and add to `.env` as `CLERK_WEBHOOK_SECRET`

## Step 5: Install Dependencies

### Frontend

```bash
cd frontend
npm install
```

### Backend

```bash
cd backend
npm install
```

## Step 6: Run the Application

### Start Backend

```bash
cd backend
npm run dev
```

Server should start on http://localhost:3000

### Start Frontend

```bash
cd frontend
npm run dev
```

Frontend should start on http://localhost:5173

## Step 7: Test Authentication Flow

1. **Visit** http://localhost:5173
2. **Click** "Sign In" or you'll be redirected to login
3. **Create Account** using email or social login
4. **Verify** you're redirected to `/dashboard`
5. **Check Database** - user should appear in `users` table
6. **Test API** - open DevTools Network tab and verify requests have `Authorization: Bearer <token>` header

## User Sync Strategy: Webhooks vs. Create-If-Not-Exists

### ✅ Recommended: Webhooks (Implemented)

**Pros:**
- Automatic synchronization
- Real-time updates
- Handles user deletions
- Production-ready

**Cons:**
- Requires webhook setup
- Needs public URL (use ngrok for local dev)

### Alternative: Create-If-Not-Exists

If you prefer simpler setup without webhooks, modify your API routes:

```typescript
import { ensureUserExists } from '../services/clerk.service';

router.get('/', requireAuth, async (req, res) => {
  const userId = req.auth!.userId;
  
  // Ensure user exists in database
  await ensureUserExists(userId);
  
  // Continue with your logic...
});
```

**Pros:**
- Simpler setup
- No webhook configuration needed

**Cons:**
- Extra database query on every request
- Won't handle user deletions
- Won't sync updates automatically

## API Usage Examples

### Making Authenticated Requests (Frontend)

```typescript
import { pipelinesAPI } from './utils/api';

// Get all pipelines
const response = await pipelinesAPI.getAll();
console.log(response.data);

// Create pipeline
await pipelinesAPI.create({
  name: 'My Pipeline',
  repository: 'https://github.com/user/repo',
  branch: 'main'
});
```

The API utility automatically attaches the Clerk session token!

### Accessing User Info (Backend)

```typescript
router.get('/profile', requireAuth, async (req, res) => {
  const userId = req.auth!.userId;
  
  // Get user from database
  const user = await getUserByClerkId(userId);
  
  res.json({ user });
});
```

## Troubleshooting

### "Missing Clerk Publishable Key" Error

- Ensure `.env.local` exists in frontend directory
- Verify the key starts with `pk_test_` or `pk_live_`
- Restart the dev server after adding env vars

### "Unauthorized" on API Calls

- Check browser DevTools → Network → Request Headers
- Verify `Authorization: Bearer <token>` is present
- Ensure backend `CLERK_SECRET_KEY` matches your Clerk app

### Webhook Not Receiving Events

- Verify webhook URL is publicly accessible
- Check Clerk Dashboard → Webhooks → Logs for errors
- Ensure `CLERK_WEBHOOK_SECRET` matches the signing secret
- Check backend logs for webhook processing errors

### User Not Appearing in Database

- Check webhook is configured correctly
- Verify database connection in backend
- Check backend logs for sync errors
- Manually trigger webhook from Clerk Dashboard

## Production Deployment

### Frontend (Vercel/Netlify)

1. Add environment variable: `VITE_CLERK_PUBLISHABLE_KEY`
2. Update `VITE_API_BASE_URL` to production backend URL

### Backend (Railway/Render/AWS)

1. Add all environment variables from `.env`
2. Update `FRONTEND_URL` to production frontend URL
3. Update Clerk webhook URL to production endpoint
4. Ensure database is accessible from backend

## Security Best Practices

✅ **Never commit `.env` files** - Add to `.gitignore`
✅ **Use different Clerk apps** for development and production
✅ **Rotate webhook secrets** periodically
✅ **Enable HTTPS** in production
✅ **Validate all user input** on backend
✅ **Use environment-specific keys** (test vs. live)

## Additional Resources

- [Clerk Documentation](https://clerk.com/docs)
- [Clerk React SDK](https://clerk.com/docs/references/react/overview)
- [Clerk Node SDK](https://clerk.com/docs/references/nodejs/overview)
- [Webhooks Guide](https://clerk.com/docs/integrations/webhooks)

---

**Need Help?** Check the Clerk Discord community or GitHub discussions.

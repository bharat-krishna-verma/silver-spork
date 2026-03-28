# Clerk Authentication - Quick Reference

## 📁 Project Structure

```
d:/major/
├── frontend/
│   ├── src/
│   │   ├── main.tsx              # ClerkProvider wrapper
│   │   ├── App.tsx               # Routing with protected routes
│   │   ├── pages/
│   │   │   └── LoginPage.tsx     # Dark-themed login UI
│   │   ├── components/
│   │   │   └── ProtectedRoute.tsx # Auth guard component
│   │   └── utils/
│   │       └── api.ts            # Axios with auto token attachment
│   ├── package.json
│   └── .env.local                # Frontend env vars
│
├── backend/
│   ├── src/
│   │   ├── server.ts             # Express server setup
│   │   ├── middleware/
│   │   │   └── auth.middleware.ts # Token validation
│   │   ├── services/
│   │   │   └── clerk.service.ts  # User sync logic
│   │   ├── controllers/
│   │   │   └── webhook.controller.ts # Clerk webhooks
│   │   ├── routes/
│   │   │   └── pipelines.routes.ts # Example protected routes
│   │   └── models/
│   │       └── user.model.ts     # PostgreSQL schema
│   ├── package.json
│   ├── tsconfig.json
│   └── .env                      # Backend env vars
│
├── CLERK_SETUP.md                # Complete setup guide
└── ENV_VARIABLES.md              # Environment variables reference
```

## 🚀 Quick Start Commands

```bash
# 1. Install frontend dependencies
cd frontend
npm install

# 2. Install backend dependencies
cd ../backend
npm install

# 3. Set up database
psql -U postgres -d cicd_dashboard
# Then run the SQL from backend/src/models/user.model.ts

# 4. Configure environment variables
# Edit frontend/.env.local and backend/.env

# 5. Start backend
cd backend
npm run dev

# 6. Start frontend (in new terminal)
cd frontend
npm run dev
```

## 🔑 Key Concepts

### Frontend: How Authentication Works

1. **ClerkProvider** wraps the entire app in `main.tsx`
2. **LoginPage** uses Clerk's `<SignIn />` component
3. **ProtectedRoute** checks auth status before rendering
4. **API utility** automatically attaches `Authorization: Bearer <token>` to requests

### Backend: How Token Validation Works

1. **requireAuth middleware** extracts token from `Authorization` header
2. Validates token with Clerk using `@clerk/clerk-sdk-node`
3. Attaches `req.auth.userId` for use in route handlers
4. Returns 401 if token is invalid or missing

### User Synchronization

**Webhook Approach (Recommended):**
- Clerk sends events when users are created/updated/deleted
- Backend webhook handler syncs to PostgreSQL
- Real-time, automatic, production-ready

**Alternative (Simpler):**
- Call `ensureUserExists(userId)` in route handlers
- Creates user on first API request
- Simpler but less robust

## 📝 Common Code Patterns

### Frontend: Making Authenticated API Calls

```typescript
import { pipelinesAPI } from './utils/api';

// Token is automatically attached!
const response = await pipelinesAPI.getAll();
```

### Frontend: Accessing User Info

```typescript
import { useUser } from '@clerk/clerk-react';

function MyComponent() {
  const { user } = useUser();
  
  return <div>Hello {user?.firstName}!</div>;
}
```

### Backend: Protected Route

```typescript
import { requireAuth } from '../middleware/auth.middleware';

router.get('/protected', requireAuth, async (req, res) => {
  const userId = req.auth!.userId; // Guaranteed to exist
  // Your logic here...
});
```

### Backend: Optional Auth

```typescript
import { optionalAuth } from '../middleware/auth.middleware';

router.get('/public', optionalAuth, async (req, res) => {
  if (req.auth) {
    // User is authenticated
  } else {
    // User is not authenticated
  }
});
```

## 🔧 Environment Variables Checklist

**Frontend (.env.local):**
- [ ] `VITE_CLERK_PUBLISHABLE_KEY` - From Clerk Dashboard
- [ ] `VITE_API_BASE_URL` - Backend URL

**Backend (.env):**
- [ ] `CLERK_SECRET_KEY` - From Clerk Dashboard
- [ ] `CLERK_WEBHOOK_SECRET` - From Clerk Webhooks
- [ ] `DATABASE_URL` - PostgreSQL connection string
- [ ] `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
- [ ] `PORT` - Server port (default: 3000)
- [ ] `FRONTEND_URL` - For CORS

## 🐛 Troubleshooting Quick Fixes

| Issue | Solution |
|-------|----------|
| "Missing Clerk Publishable Key" | Add to `.env.local`, restart dev server |
| "Unauthorized" on API calls | Check `CLERK_SECRET_KEY` matches your app |
| User not in database | Verify webhook is configured and receiving events |
| CORS errors | Update `FRONTEND_URL` in backend `.env` |
| Webhook not working | Use ngrok for local dev, check signing secret |

## 📚 Documentation Files

- **CLERK_SETUP.md** - Complete step-by-step setup guide
- **ENV_VARIABLES.md** - Detailed environment variables reference
- **implementation_plan.md** - Technical implementation details

## 🎯 Next Steps

1. ✅ Review the implementation plan
2. ⚙️ Configure Clerk account and get API keys
3. 🗄️ Set up PostgreSQL database
4. 🔧 Configure environment variables
5. 🚀 Run the application
6. 🧪 Test authentication flow
7. 🔗 Set up webhooks for user sync

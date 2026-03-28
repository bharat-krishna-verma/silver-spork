# Environment Variables Reference

Complete list of environment variables required for the CI/CD Dashboard.

## Frontend Environment Variables

Create a `.env.local` file in the `frontend/` directory:

```env
# Clerk Authentication
# Get from: https://dashboard.clerk.com → API Keys
VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_publishable_key_here

# Backend API Configuration
VITE_API_BASE_URL=http://localhost:3000/api
```

### Variable Descriptions

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `VITE_CLERK_PUBLISHABLE_KEY` | ✅ Yes | Clerk publishable key for frontend authentication | `pk_test_abc123...` |
| `VITE_API_BASE_URL` | ✅ Yes | Base URL for backend API requests | `http://localhost:3000/api` |

---

## Backend Environment Variables

Create a `.env` file in the `backend/` directory:

```env
# Clerk Authentication
CLERK_SECRET_KEY=sk_test_your_secret_key_here
CLERK_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
CLERK_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/cicd_dashboard
DB_HOST=localhost
DB_PORT=5432
DB_NAME=cicd_dashboard
DB_USER=postgres
DB_PASSWORD=your_password_here

# Server Configuration
PORT=3000
NODE_ENV=development

# CORS Configuration
FRONTEND_URL=http://localhost:5173
```

### Variable Descriptions

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `CLERK_SECRET_KEY` | ✅ Yes | Clerk secret key for backend token verification | `sk_test_xyz789...` |
| `CLERK_PUBLISHABLE_KEY` | ⚠️ Optional | Clerk publishable key (for reference) | `pk_test_abc123...` |
| `CLERK_WEBHOOK_SECRET` | ✅ Yes* | Webhook signing secret from Clerk | `whsec_def456...` |
| `DATABASE_URL` | ✅ Yes | Full PostgreSQL connection string | `postgresql://user:pass@localhost:5432/db` |
| `DB_HOST` | ✅ Yes | PostgreSQL host | `localhost` |
| `DB_PORT` | ✅ Yes | PostgreSQL port | `5432` |
| `DB_NAME` | ✅ Yes | Database name | `cicd_dashboard` |
| `DB_USER` | ✅ Yes | Database username | `postgres` |
| `DB_PASSWORD` | ✅ Yes | Database password | `your_password` |
| `PORT` | ⚠️ Optional | Server port (default: 3000) | `3000` |
| `NODE_ENV` | ⚠️ Optional | Environment mode | `development` or `production` |
| `FRONTEND_URL` | ✅ Yes | Frontend URL for CORS | `http://localhost:5173` |

\* Required if using webhook-based user sync (recommended)

---

## How to Get Clerk Keys

### 1. Publishable Key (`VITE_CLERK_PUBLISHABLE_KEY`)

1. Go to https://dashboard.clerk.com
2. Select your application
3. Navigate to **API Keys**
4. Copy the **Publishable Key** (starts with `pk_test_` or `pk_live_`)

### 2. Secret Key (`CLERK_SECRET_KEY`)

1. Same location as publishable key
2. Copy the **Secret Key** (starts with `sk_test_` or `sk_live_`)
3. ⚠️ **Never expose this in frontend code or commit to Git**

### 3. Webhook Secret (`CLERK_WEBHOOK_SECRET`)

1. Go to **Webhooks** in Clerk Dashboard
2. Click **Add Endpoint**
3. Enter your webhook URL: `https://your-domain.com/api/webhooks/clerk`
4. Subscribe to events: `user.created`, `user.updated`, `user.deleted`
5. Copy the **Signing Secret** (starts with `whsec_`)

---

## Environment-Specific Configuration

### Development

```env
# Frontend
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_API_BASE_URL=http://localhost:3000/api

# Backend
CLERK_SECRET_KEY=sk_test_...
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

### Production

```env
# Frontend
VITE_CLERK_PUBLISHABLE_KEY=pk_live_...
VITE_API_BASE_URL=https://api.yourdomain.com/api

# Backend
CLERK_SECRET_KEY=sk_live_...
NODE_ENV=production
FRONTEND_URL=https://yourdomain.com
DATABASE_URL=postgresql://user:pass@prod-db.example.com:5432/cicd_dashboard
```

---

## Security Best Practices

✅ **Add `.env` and `.env.local` to `.gitignore`**
```gitignore
# Environment variables
.env
.env.local
.env.*.local
```

✅ **Use different Clerk apps for dev and prod**
- Create separate applications in Clerk Dashboard
- Use test keys (`pk_test_`, `sk_test_`) in development
- Use live keys (`pk_live_`, `sk_live_`) in production

✅ **Never commit secrets to version control**
- Use environment variables in CI/CD pipelines
- Use secret management tools (AWS Secrets Manager, Vault, etc.)

✅ **Rotate secrets periodically**
- Regenerate API keys every 90 days
- Update webhook secrets if compromised

---

## Validation Checklist

Before running the application, verify:

- [ ] Frontend `.env.local` exists with `VITE_CLERK_PUBLISHABLE_KEY`
- [ ] Backend `.env` exists with `CLERK_SECRET_KEY`
- [ ] Database credentials are correct and DB is accessible
- [ ] Webhook secret is configured (if using webhooks)
- [ ] CORS `FRONTEND_URL` matches your frontend URL
- [ ] All keys are from the same Clerk application
- [ ] Test vs. Live keys match your environment

---

## Troubleshooting

**"Missing Clerk Publishable Key" Error**
- Ensure `.env.local` exists in `frontend/` directory
- Restart dev server after adding env vars
- Check for typos in variable names (must start with `VITE_`)

**"Unauthorized" API Errors**
- Verify `CLERK_SECRET_KEY` matches your Clerk app
- Check that frontend and backend use keys from the same Clerk app
- Ensure backend is reading `.env` file correctly

**Database Connection Errors**
- Test connection: `psql -h localhost -U postgres -d cicd_dashboard`
- Verify all DB credentials are correct
- Ensure PostgreSQL is running

**Webhook Not Working**
- Verify webhook URL is publicly accessible (use ngrok for local dev)
- Check `CLERK_WEBHOOK_SECRET` matches Clerk Dashboard
- Review Clerk Dashboard → Webhooks → Logs for errors

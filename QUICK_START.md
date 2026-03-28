# Quick Start Guide - CI/CD Dashboard

## 🚀 Running the Project

### Frontend (Currently Running ✅)

The frontend is now running at **http://localhost:5173**

```bash
cd frontend
npm run dev
```

**Status**: ✅ Running on port 5173

### What's Working Now

✅ **Dashboard UI** - Full dark-themed interface with:
- Sidebar navigation
- System status header
- Pipeline status widget (recent builds)
- Metrics widget (success rate, avg duration)
- Active runs widget (running pipelines)
- Deployment logs widget
- Quick stats grid

✅ **Mock Data** - Using sample data from `constants/mockData.ts`

✅ **Responsive Grid** - 12-column Tailwind grid layout

✅ **Component Architecture** - Modular, reusable components

### What's Not Yet Configured

⚠️ **Authentication** - Clerk integration is prepared but not active
- Files are ready in `pages/LoginPage.tsx` and `components/ProtectedRoute.tsx`
- Simplified for demo: removed Clerk from `App.tsx` and `main.tsx`
- To enable: Add Clerk keys to `.env.local` and restore original files

⚠️ **Backend API** - Not started yet
- Backend code is ready in `backend/` directory
- Needs: `npm install` and `npm run dev`
- Requires: PostgreSQL database setup

⚠️ **Real Data** - Currently using mock data
- Replace `MOCK_PIPELINES` with API calls when backend is ready

## 📋 Next Steps

### 1. View the Dashboard
Open http://localhost:5173 in your browser to see the dashboard!

### 2. Set Up Backend (Optional)
```bash
# Install dependencies
cd backend
npm install

# Configure database (see ENV_VARIABLES.md)
# Edit backend/.env with your PostgreSQL credentials

# Start server
npm run dev
```

### 3. Enable Authentication (Optional)
```bash
# Get Clerk keys from https://dashboard.clerk.com
# Add to frontend/.env.local:
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_API_BASE_URL=http://localhost:3000/api

# Restore original App.tsx and main.tsx with Clerk
```

### 4. Connect to Real API
Once backend is running, update `constants/mockData.ts` to fetch from API:
```typescript
import { pipelinesAPI } from '@/utils/api';

export const fetchPipelines = async () => {
  const response = await pipelinesAPI.getAll();
  return response.data;
};
```

## 🎨 Customizing the Dashboard

### Change Colors
Edit component files in `components/dashboard/`:
- Success: `emerald-400`
- Failed: `red-400`
- Running: `yellow-400`

### Add New Widgets
1. Create new component in `components/dashboard/`
2. Add to `components/dashboard/index.ts`
3. Import and use in `pages/CICDDashboard.tsx`

### Modify Layout
Edit the grid in `pages/CICDDashboard.tsx`:
```typescript
<div className="p-6 grid grid-cols-12 gap-4">
  {/* Change col-span-* values to adjust widget sizes */}
</div>
```

## 🐛 Troubleshooting

**Port 5173 already in use?**
```bash
# Kill the process or change port in vite.config.ts
```

**Styles not loading?**
```bash
# Restart dev server
npm run dev
```

**TypeScript errors?**
- Ignore errors in old `ci-cd-dashboard.tsx` (can be deleted)
- Frontend components are all working correctly

## 📁 Project Structure

```
frontend/
├── src/
│   ├── pages/
│   │   └── CICDDashboard.tsx     # Main dashboard page
│   ├── components/dashboard/     # All widget components
│   ├── types/                    # TypeScript definitions
│   ├── constants/                # Mock data
│   └── utils/                    # API client
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── tsconfig.json

backend/
├── src/
│   ├── server.ts                 # Express server
│   ├── middleware/               # Auth middleware
│   ├── routes/                   # API routes
│   ├── services/                 # Business logic
│   └── models/                   # Database models
└── package.json
```

## 🎯 Current Demo Features

- ✅ Dark mode UI with slate color scheme
- ✅ Grid-based "inventory slot" layout
- ✅ Status indicators (success/failed/running)
- ✅ Progress bars and animations
- ✅ Terminal-style log viewer
- ✅ Responsive design
- ✅ TypeScript type safety
- ✅ Modular component architecture

---

**Enjoy your CI/CD Dashboard!** 🎉

For full authentication and backend integration, see:
- `CLERK_SETUP.md` - Authentication setup
- `ENV_VARIABLES.md` - Environment configuration
- `COMPONENT_STRUCTURE.md` - Component documentation

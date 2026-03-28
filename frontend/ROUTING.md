# Routing Structure Documentation

## 📁 Complete Route Structure

```
Public Routes:
├── / → LandingPage
├── /sign-in/* → SignInPage (Clerk)
└── /sign-up/* → SignUpPage (Clerk)

Protected Routes (DashboardLayout):
├── /dashboard → CICDDashboard
├── /pipelines → PipelinesPage
├── /pipelines/:id → PipelineDetailsPage
├── /pipelines/:id/run/:runId → RunDetailsPage
├── /integrations → IntegrationsPage
└── /settings → SettingsPage
```

## 🎯 Key Features

### Clerk Authentication
- Public routes accessible to all
- Protected routes require sign-in
- Automatic redirect to `/sign-in` for unauthenticated users
- Seamless integration with `<SignedIn>` and `<SignedOut>` components

### DashboardLayout
- Fixed sidebar navigation (game/IDE style)
- Top navigation bar with search and user profile
- Responsive design with `<Outlet />` for nested routes

### Page Shells
All pages include placeholder content ready for real data integration.

## 🚀 Usage

Navigate between routes:
```typescript
import { Link } from 'react-router-dom';

<Link to="/pipelines">View Pipelines</Link>
<Link to="/pipelines/123">Pipeline Details</Link>
<Link to="/pipelines/123/run/456">Run Logs</Link>
```

## 📝 Files Created

- `App.tsx` - Main router with Clerk
- `layouts/DashboardLayout.tsx` - Layout wrapper
- `components/layout/Sidebar.tsx` - Navigation sidebar
- `components/layout/TopNav.tsx` - Top navigation
- `pages/LandingPage.tsx` - Public landing
- `pages/SignInPage.tsx` - Clerk sign-in
- `pages/SignUpPage.tsx` - Clerk sign-up
- `pages/PipelinesPage.tsx` - Pipeline list
- `pages/PipelineDetailsPage.tsx` - Pipeline details
- `pages/RunDetailsPage.tsx` - Run logs
- `pages/IntegrationsPage.tsx` - Integrations
- `pages/SettingsPage.tsx` - Settings
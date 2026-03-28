# CI/CD Dashboard - Component Structure

## 📁 Refactored Project Structure

```
frontend/src/
├── pages/
│   ├── CICDDashboard.tsx         # Main dashboard page (entry point)
│   └── LoginPage.tsx             # Authentication page
│
├── components/
│   ├── dashboard/
│   │   ├── Sidebar.tsx           # Navigation sidebar with logo & user profile
│   │   ├── DashboardHeader.tsx   # Header with title & system status
│   │   ├── PipelineStatusWidget.tsx  # Recent builds list
│   │   ├── MetricsWidget.tsx     # Success rate & avg duration
│   │   ├── ActiveRunsWidget.tsx  # Currently running pipelines
│   │   ├── LogsWidget.tsx        # Terminal-style log viewer
│   │   ├── QuickStatsWidget.tsx  # Build statistics grid
│   │   └── index.ts              # Barrel export
│   └── ProtectedRoute.tsx        # Auth guard
│
├── types/
│   └── dashboard.types.ts        # TypeScript interfaces
│
├── constants/
│   └── mockData.ts               # Mock data for development
│
├── utils/
│   └── api.ts                    # API client with auth
│
├── App.tsx                       # Routing configuration
└── main.tsx                      # App entry with ClerkProvider
```

## 🧩 Component Breakdown

### Core Layout Components

#### **Sidebar** (`components/dashboard/Sidebar.tsx`)
- Logo and branding
- Navigation menu items
- User profile section
- Props: `navItems`, `userProfile`

#### **DashboardHeader** (`components/dashboard/DashboardHeader.tsx`)
- Page title and subtitle
- System status indicator (operational/degraded/down)
- Props: `title`, `subtitle`, `systemStatus`

### Widget Components

#### **PipelineStatusWidget** (`components/dashboard/PipelineStatusWidget.tsx`)
- Displays recent pipeline builds
- Status indicators with icons
- Commit hash and duration
- Props: `pipelines[]`

#### **MetricsWidget** (`components/dashboard/MetricsWidget.tsx`)
- Build success rate with progress bar
- Average pipeline duration
- Props: `successRate`, `avgDuration`

#### **ActiveRunsWidget** (`components/dashboard/ActiveRunsWidget.tsx`)
- Currently running pipeline
- Progress bar with percentage
- Time estimates
- Props: `activeRun`

#### **LogsWidget** (`components/dashboard/LogsWidget.tsx`)
- Terminal-style log display
- Line numbers
- Highlighted current line
- Props: `logs[]`, `pipelineName`

#### **QuickStatsWidget** (`components/dashboard/QuickStatsWidget.tsx`)
- Grid of statistics cards
- Success/Failed/Running counts
- Icon-based visual indicators
- Props: `stats[]`

## 🎯 Benefits of This Structure

### ✅ Modularity
- Each component has a single responsibility
- Easy to test components in isolation
- Reusable across different pages

### ✅ Maintainability
- Clear separation of concerns
- Easy to locate and update specific features
- Reduced code duplication

### ✅ Scalability
- Add new widgets without touching existing code
- Easy to create variations of components
- Simple to add new pages

### ✅ Type Safety
- Centralized type definitions
- Props are strongly typed
- Compile-time error checking

### ✅ Developer Experience
- Barrel exports for clean imports
- Mock data separated from components
- Clear file organization

## 📝 Usage Examples

### Importing Components

```typescript
// Using barrel export
import { 
  Sidebar, 
  DashboardHeader, 
  PipelineStatusWidget 
} from '../components/dashboard';

// Or individual imports
import Sidebar from '../components/dashboard/Sidebar';
```

### Using in Pages

```typescript
import { MOCK_PIPELINES } from '../constants/mockData';
import { PipelineStatusWidget } from '../components/dashboard';

function MyPage() {
  return (
    <div>
      <PipelineStatusWidget pipelines={MOCK_PIPELINES} />
    </div>
  );
}
```

### Customizing Components

```typescript
// Custom system status
<DashboardHeader
  title="Custom Title"
  subtitle="Custom subtitle"
  systemStatus="degraded"  // operational | degraded | down
/>

// Custom stats
<QuickStatsWidget stats={[
  { label: 'Custom', value: 100, color: 'success' }
]} />
```

## 🔄 Replacing Mock Data with Real API

When ready to connect to your backend:

1. **Update constants/mockData.ts** to fetch from API:
```typescript
// Before
export const MOCK_PIPELINES = [...];

// After
export const fetchPipelines = async () => {
  const response = await pipelinesAPI.getAll();
  return response.data;
};
```

2. **Update page component** to use async data:
```typescript
const [pipelines, setPipelines] = useState([]);

useEffect(() => {
  fetchPipelines().then(setPipelines);
}, []);
```

## 🎨 Styling Consistency

All components follow the same design system:
- **Background**: `bg-slate-900` for cards, `bg-slate-950` for main
- **Borders**: `border-slate-800`
- **Text**: `text-white` for primary, `text-gray-400` for secondary
- **Accents**: `violet-400` for primary actions
- **Status Colors**: `emerald-400` (success), `red-400` (failed), `yellow-400` (running)

## 📚 Next Steps

1. ✅ Components are ready to use
2. 🔌 Connect to backend API (replace mock data)
3. 🧪 Add unit tests for components
4. 📱 Enhance responsive design for mobile
5. ♿ Add accessibility features (ARIA labels)
6. 🎭 Add loading states and error handling
7. 🔄 Implement real-time updates (WebSockets)

---

**Old File**: The original `ci-cd-dashboard.tsx` can be deleted - all functionality is now in the modular structure!

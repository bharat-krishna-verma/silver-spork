# CI/CD Dashboard - Pipeline Monitoring Tool

A high-fidelity, modern dashboard UI for monitoring CI/CD pipelines from GitHub Actions, GitLab CI, and Jenkins. Built with React, TypeScript, and Tailwind CSS.

## 🎨 Design Philosophy

This dashboard follows a **dark, grid-based aesthetic** inspired by inventory/slot-based interfaces:

- **Dark Mode**: Deep slate-gray/charcoal background palette
- **Modular "Slot" Layout**: High-density grid with widgets as "modules"
- **Borders & Containment**: Distinct borders with lighter backgrounds for depth
- **Accent Colors**: Vibrant status colors (Green/Red/Yellow) that pop
- **Gamified Feel**: Professional command center with a modern, engaging aesthetic

## 🚀 Quick Start

### Option 1: View Standalone HTML (Fastest)
Simply open `index.html` in your browser - no build process required!

```bash
# On Windows
start index.html

# On macOS
open index.html

# On Linux
xdg-open index.html
```

### Option 2: Use the React Component
Import the component into your React/TypeScript project:

```tsx
import CICDDashboard from './ci-cd-dashboard';

function App() {
  return <CICDDashboard />;
}
```

## 📦 Features

### Sidebar Navigation
- **Dashboard** - Main overview (active)
- **Integrations** - Connect to GitHub Actions, GitLab CI, Jenkins
- **Pipelines** - Manage pipeline configurations
- **Settings** - User preferences and system settings
- **User Profile** - Account information at bottom

### Dashboard Widgets

#### 1. Recent Builds (Pipeline Status)
- List of last 4 pipeline runs
- Status indicators (Success/Failed/Running)
- Commit hash and execution time
- Hover effects for interactivity

#### 2. Metrics Card
- **Build Success Rate**: 94% with visual progress bar
- **Average Duration**: 3m 12s
- Clean, centered layout with gradient accents

#### 3. Active Runs
- Real-time monitoring of running pipelines
- Progress bar with percentage
- Estimated time remaining
- Pulsing indicators for active status

#### 4. Deployment Logs
- Terminal-style log viewer
- Last 5 lines of deployment output
- Syntax highlighting for current line
- Monospace font for readability

#### 5. Quick Stats Grid
- **47** Successful builds
- **3** Failed builds
- **2** Currently running
- Icon-based visual indicators

## 🎯 Key UI Components

### Status Colors
- 🟢 **Success**: Emerald green (`emerald-400`)
- 🔴 **Failed**: Red (`red-400`)
- 🟡 **Running**: Yellow (`yellow-400`)

### Typography
- **Font**: Inter (Google Fonts)
- **Weights**: 400, 500, 600, 700, 800
- **Monospace**: For commit hashes and logs

### Layout
- **Grid System**: 12-column responsive grid
- **Spacing**: Consistent 4px base unit
- **Borders**: `slate-800` for subtle separation
- **Backgrounds**: `slate-900` for cards, `slate-950` for main background

## 🛠️ Tech Stack

- **React 18.2.0** - UI library
- **Tailwind CSS** - Utility-first styling
- **Lucide React** - Modern icon library
- **TypeScript** - Type safety (in `.tsx` component)

## 📱 Responsive Design

The dashboard is optimized for desktop but includes responsive breakpoints:
- **Desktop (lg)**: Full grid layout with all widgets
- **Tablet**: Stacked layout with adjusted columns
- **Mobile**: Single-column layout (prioritized for desktop)

## 🎨 Customization

### Changing Colors
Edit the Tailwind classes in the component:
```tsx
// Success color
'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'

// Failed color
'text-red-400 bg-red-500/10 border-red-500/30'
```

### Adding New Widgets
Follow the existing pattern:
```tsx
<div className="col-span-12 lg:col-span-6 bg-slate-900 border border-slate-800 rounded-md">
  <div className="p-4 border-b border-slate-800">
    <h3 className="text-lg font-bold text-white">Widget Title</h3>
  </div>
  <div className="p-4">
    {/* Widget content */}
  </div>
</div>
```

## 📄 Files

- `ci-cd-dashboard.tsx` - Main React component (TypeScript)
- `index.html` - Standalone HTML version (no build required)
- `README.md` - This file

## 🔮 Future Enhancements

- Real-time WebSocket integration for live updates
- Interactive pipeline visualization
- Filtering and search functionality
- Dark/Light theme toggle
- Export logs functionality
- Notification system for build failures

## 📝 License

MIT License - Feel free to use this in your projects!

---

**Built with ❤️ for developers who love beautiful, functional dashboards**

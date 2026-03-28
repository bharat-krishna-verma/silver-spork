# Theme Refactoring Guide - Strict Style Mapping

## 🎯 Critical Rule: Dark Mode is Default

**The `dark:` prefix is ONLY for dark mode overrides. Light mode comes FIRST in the className.**

This ensures that without the `dark` class, the component looks exactly like the original dark design.

---

## 📋 Strict Style Mapping Table

| Element Type | Original (Dark Only) | New (Light + Dark) |
|-------------|---------------------|-------------------|
| **Main Background** | `bg-slate-950` | `bg-gray-50 dark:bg-slate-950` |
| **Panel/Card Background** | `bg-slate-900` | `bg-white dark:bg-slate-900` |
| **Container Background** | `bg-slate-800` | `bg-white dark:bg-slate-800` |
| **Borders** | `border-slate-800` | `border-gray-200 dark:border-slate-800` |
| **Borders (Subtle)** | `border-slate-700` | `border-gray-200 dark:border-slate-700` |
| **Primary Text** | `text-slate-100` or `text-white` | `text-gray-900 dark:text-slate-100` |
| **Secondary Text** | `text-slate-400` | `text-gray-500 dark:text-slate-400` |
| **Tertiary Text** | `text-slate-500` or `text-gray-500` | `text-gray-400 dark:text-slate-500` |
| **Hover Background** | `hover:bg-slate-800` | `hover:bg-gray-100 dark:hover:bg-slate-800` |
| **Hover Background (Alt)** | `hover:bg-slate-700` | `hover:bg-gray-200 dark:hover:bg-slate-700` |
| **Hover Text** | `hover:text-slate-100` | `hover:text-gray-900 dark:hover:text-slate-100` |

---

## 💡 Example: Inventory Card/Widget Component

### Before (Dark Mode Only)
```typescript
const InventoryCard = () => {
  return (
    <div className="p-6 bg-slate-900 border border-slate-800 rounded-lg">
      <h3 className="text-lg font-semibold text-slate-100 mb-4">
        Pipeline Status
      </h3>
      <div className="space-y-3">
        <div className="p-3 bg-slate-800 border border-slate-700 rounded-md">
          <p className="text-sm font-medium text-slate-100">Backend API</p>
          <p className="text-xs text-slate-400 mt-1">Last run: 2m ago</p>
        </div>
        <div className="p-3 bg-slate-800 border border-slate-700 rounded-md hover:bg-slate-700 transition-colors cursor-pointer">
          <p className="text-sm font-medium text-slate-100">Frontend Web</p>
          <p className="text-xs text-slate-400 mt-1">Last run: 5m ago</p>
        </div>
      </div>
    </div>
  );
};
```

### After (Light + Dark Mode - Dark Preserved Exactly)
```typescript
const InventoryCard = () => {
  return (
    <div className="p-6 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg transition-colors">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-slate-100 mb-4">
        Pipeline Status
      </h3>
      <div className="space-y-3">
        <div className="p-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-md transition-colors">
          <p className="text-sm font-medium text-gray-900 dark:text-slate-100">Backend API</p>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">Last run: 2m ago</p>
        </div>
        <div className="p-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-md hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors cursor-pointer">
          <p className="text-sm font-medium text-gray-900 dark:text-slate-100">Frontend Web</p>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">Last run: 5m ago</p>
        </div>
      </div>
    </div>
  );
};
```

---

## 🔍 Key Differences Explained

### 1. **Background Colors**
```typescript
// Outer card
className="bg-white dark:bg-slate-900"
// Light: white, Dark: slate-900 (original)

// Inner items
className="bg-white dark:bg-slate-800"
// Light: white, Dark: slate-800 (original)
```

### 2. **Borders**
```typescript
className="border-gray-200 dark:border-slate-800"
// Light: gray-200 (subtle), Dark: slate-800 (original)
```

### 3. **Text Colors**
```typescript
// Primary text
className="text-gray-900 dark:text-slate-100"
// Light: gray-900 (almost black), Dark: slate-100 (original)

// Secondary text
className="text-gray-500 dark:text-slate-400"
// Light: gray-500 (medium gray), Dark: slate-400 (original)
```

### 4. **Hover States**
```typescript
className="hover:bg-gray-100 dark:hover:bg-slate-700"
// Light: gray-100 (subtle), Dark: slate-700 (original)
```

### 5. **Transitions**
```typescript
className="transition-colors"
// Add this to any element that changes color for smooth theme switching
```

---

## 📝 Complete Widget Example with All States

```typescript
import React from 'react';
import { CheckCircle2, XCircle, Clock } from 'lucide-react';

interface BuildStatus {
  id: string;
  name: string;
  status: 'success' | 'failed' | 'running';
  lastRun: string;
}

const BuildStatusWidget: React.FC = () => {
  const builds: BuildStatus[] = [
    { id: '1', name: 'Backend API', status: 'success', lastRun: '2m ago' },
    { id: '2', name: 'Frontend Web', status: 'running', lastRun: '5m ago' },
    { id: '3', name: 'Mobile App', status: 'failed', lastRun: '10m ago' },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-400" />;
      case 'running':
        return <Clock className="w-4 h-4 text-yellow-400" />;
      default:
        return null;
    }
  };

  return (
    <div className="p-6 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-slate-100">
          Recent Builds
        </h3>
        <button className="text-sm text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 transition-colors">
          View All
        </button>
      </div>

      {/* Build List */}
      <div className="space-y-2">
        {builds.map((build) => (
          <div
            key={build.id}
            className="p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-md hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getStatusIcon(build.status)}
                <p className="text-sm font-medium text-gray-900 dark:text-slate-100">
                  {build.name}
                </p>
              </div>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                {build.lastRun}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-slate-700">
        <p className="text-xs text-gray-500 dark:text-slate-400 text-center">
          Last updated: Just now
        </p>
      </div>
    </div>
  );
};

export default BuildStatusWidget;
```

---

## ✅ Verification Checklist

After refactoring a component, verify:

- [ ] **Dark mode looks identical** to the original (no visual changes)
- [ ] **Light mode has high contrast** (text is readable)
- [ ] **Borders are visible** in both modes
- [ ] **Hover states work** in both modes
- [ ] **Transitions are smooth** when switching themes
- [ ] **No arbitrary colors** - only gray/white for light, slate for dark
- [ ] **Accent colors unchanged** (violet, emerald, red, yellow stay the same)

---

## 🚫 Common Mistakes to Avoid

### ❌ Wrong: Changing dark mode colors
```typescript
// This changes the dark mode appearance!
className="bg-slate-900 dark:bg-slate-800"
```

### ✅ Correct: Light first, dark override
```typescript
// This preserves dark mode exactly
className="bg-white dark:bg-slate-900"
```

### ❌ Wrong: Forgetting transitions
```typescript
className="bg-white dark:bg-slate-900"
```

### ✅ Correct: Add transition-colors
```typescript
className="bg-white dark:bg-slate-900 transition-colors"
```

### ❌ Wrong: Using arbitrary colors
```typescript
className="bg-blue-50 dark:bg-slate-900"
```

### ✅ Correct: Stick to gray/white and slate
```typescript
className="bg-gray-50 dark:bg-slate-900"
```

---

## 🎨 Light Mode Color Palette

Use ONLY these colors for light mode:

**Backgrounds:**
- `bg-gray-50` - Page background
- `bg-white` - Cards/panels
- `bg-gray-100` - Hover states

**Borders:**
- `border-gray-200` - Standard borders
- `border-gray-300` - Emphasized borders

**Text:**
- `text-gray-900` - Primary text (headings, important)
- `text-gray-700` - Secondary text
- `text-gray-500` - Tertiary text (labels, timestamps)
- `text-gray-400` - Disabled/subtle text

**Accents (same in both modes):**
- `text-violet-600` / `bg-violet-600` - Primary actions
- `text-emerald-400` - Success
- `text-red-400` - Error
- `text-yellow-400` - Warning

---

**Result**: A theme system that preserves your original dark "inventory" aesthetic pixel-perfectly while adding a clean, high-contrast light mode! 🎨✨

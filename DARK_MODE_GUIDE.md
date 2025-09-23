# Dark Mode Implementation Guide

## Overview

This project now includes a comprehensive dark mode system using Tailwind CSS and React Context.

## Components Added

### 1. ThemeContext (`context/ThemeContext.js`)

- Manages theme state (light/dark)
- Persists theme preference in localStorage
- Respects system preference on first visit
- Provides `useTheme` hook for components

### 2. ThemeToggle (`components/ThemeToggle.js`)

- Beautiful animated toggle button
- Sun/moon icons with smooth transitions
- Integrated into Navbar

### 3. Updated Configuration

- `tailwind.config.js`: Added `darkMode: 'class'`
- `app/layout.js`: Wrapped with ThemeProvider
- Added dark mode classes to body element

## Usage Pattern

### In Components

```jsx
// For backgrounds
className = "bg-white dark:bg-gray-800";

// For text
className = "text-gray-900 dark:text-gray-100";

// For borders
className = "border-gray-200 dark:border-gray-700";

// For hover states
className = "hover:bg-gray-100 dark:hover:bg-gray-700";
```

### Using Theme Context

```jsx
import { useTheme } from "@/context/ThemeContext";

const MyComponent = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div
      className={
        theme === "dark" ? "dark-specific-class" : "light-specific-class"
      }
    >
      {/* Component content */}
    </div>
  );
};
```

## Components Updated

### ✅ Completed

- [x] ThemeContext
- [x] ThemeToggle
- [x] Navbar
- [x] Layout (root)
- [x] Loading component
- [x] Home page (partial)
- [x] Tailwind config

### 🔄 Needs Dark Mode Implementation

- [ ] Login page (`app/login/page.js`)
- [ ] Register page (`app/register/page.js`)
- [ ] Profile page (`app/profile/page.js`)
- [ ] Quizzes page (`app/quizzes/page.js`)
- [ ] Quiz create page (`app/quiz/create/page.js`)
- [ ] Quiz detail page (`app/quiz/[id]/page.js`)
- [ ] Leaderboard page (`app/quiz/[id]/leaderboard/page.js`)

## Dark Mode Color Scheme

### Backgrounds

- Light: `bg-white`, `bg-gray-50`, `bg-gray-100`
- Dark: `dark:bg-gray-800`, `dark:bg-gray-900`, `dark:bg-gray-700`

### Text

- Light: `text-gray-900`, `text-gray-800`, `text-gray-600`
- Dark: `dark:text-gray-100`, `dark:text-gray-200`, `dark:text-gray-300`

### Borders

- Light: `border-gray-200`, `border-gray-300`
- Dark: `dark:border-gray-700`, `dark:border-gray-600`

### Cards/Surfaces

- Light: `bg-white shadow-lg`
- Dark: `dark:bg-gray-800 dark:shadow-2xl`

## Implementation Steps for Each Page

1. **Update main container backgrounds**

   ```jsx
   // From
   className = "bg-gray-50";
   // To
   className = "bg-gray-50 dark:bg-gray-900";
   ```

2. **Update card/surface backgrounds**

   ```jsx
   // From
   className = "bg-white";
   // To
   className = "bg-white dark:bg-gray-800";
   ```

3. **Update text colors**

   ```jsx
   // From
   className = "text-gray-800";
   // To
   className = "text-gray-800 dark:text-gray-100";
   ```

4. **Update borders**

   ```jsx
   // From
   className = "border-gray-200";
   // To
   className = "border-gray-200 dark:border-gray-700";
   ```

5. **Update form elements**
   ```jsx
   // From
   className = "bg-gray-50 border-gray-200 text-gray-800";
   // To
   className =
     "bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-800 dark:text-gray-100";
   ```

## Testing

- Toggle between light and dark modes using the theme toggle in the navbar
- Check that theme preference persists on page reload
- Verify all text remains readable in both modes
- Ensure proper contrast ratios are maintained

## Notes

- All gradient backgrounds work well in both modes
- Button gradients remain unchanged as they provide good contrast
- Focus states and hover effects are maintained
- Smooth transitions are added for theme switching

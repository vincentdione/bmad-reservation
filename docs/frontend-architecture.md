# Architecture Frontend — Plateforme de Location Luxe

> **Framework:** Next.js 15 App Router  
> **Langage:** TypeScript 5 (strict)  
> **Styling:** TailwindCSS v4  
> **State:** Zustand + TanStack Query  
> **Animation:** Framer Motion  
> **Design:** Luxury modern — inspiré Airbnb Luxe, Aman, Séjour.sn

---

## 1. Folder Structure

```
apps/web/
├── public/
│   ├── images/
│   │   ├── brand/
│   │   │   ├── logo.svg
│   │   │   ├── logo-full.svg
│   │   │   └── favicon.ico
│   │   ├── ui/
│   │   │   ├── empty-state.svg
│   │   │   ├── error-state.svg
│   │   │   └── not-found.svg
│   │   └── social/
│   │       ├── og-default.jpg
│   │       └── og-listing.jpg
│   ├── fonts/
│   │   ├── Satoshi-Variable.woff2
│   │   └── Chillax-Variable.woff2
│   ├── locales/
│   │   ├── fr/
│   │   │   ├── common.json
│   │   │   ├── property.json
│   │   │   ├── booking.json
│   │   │   └── auth.json
│   │   └── en/
│   ├── manifest.json
│   └── robots.txt
│
├── src/
│   ├── app/                              # App Router
│   │   ├── (public)/                     # Guest layout — landing, search, detail
│   │   │   ├── layout.tsx                # PublicLayout (header minimal)
│   │   │   ├── page.tsx                  # Landing page (hero + featured)
│   │   │   ├── search/
│   │   │   │   ├── page.tsx              # Search results page
│   │   │   │   └── loading.tsx           # Search skeleton
│   │   │   ├── properties/
│   │   │   │   └── [slug]/
│   │   │   │       ├── page.tsx          # Property detail
│   │   │   │       └── loading.tsx
│   │   │   └── auth/
│   │   │       ├── login/
│   │   │       │   └── page.tsx
│   │   │       ├── register/
│   │   │       │   └── page.tsx
│   │   │       └── callback/
│   │   │           └── page.tsx          # OAuth callbacks
│   │   │
│   │   ├── (guest-dashboard)/            # Guest layout — sidebar
│   │   │   ├── layout.tsx                # DashboardLayout (sidebar + header)
│   │   │   ├── bookings/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx
│   │   │   ├── trips/
│   │   │   │   └── page.tsx
│   │   │   ├── wishlists/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx
│   │   │   ├── messages/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [conversationId]/
│   │   │   │       └── page.tsx
│   │   │   └── profile/
│   │   │       ├── page.tsx
│   │   │       └── verify/
│   │   │           └── page.tsx
│   │   │
│   │   ├── (host)/                       # Host layout — sidebar menu
│   │   │   ├── layout.tsx                # HostLayout
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx              # Host overview + stats
│   │   │   ├── properties/
│   │   │   │   ├── page.tsx              # My properties list
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx          # Property creation wizard
│   │   │   │   └── [id]/
│   │   │   │       ├── edit/
│   │   │   │       │   └── page.tsx
│   │   │   │       ├── calendar/
│   │   │   │       │   └── page.tsx
│   │   │   │       ├── pricing/
│   │   │   │       │   └── page.tsx
│   │   │   │       └── analytics/
│   │   │   │           └── page.tsx
│   │   │   ├── reservations/
│   │   │   │   └── page.tsx
│   │   │   ├── earnings/
│   │   │   │   └── page.tsx
│   │   │   └── reviews/
│   │   │       └── page.tsx
│   │   │
│   │   ├── (admin)/                      # Admin layout
│   │   │   ├── layout.tsx
│   │   │   ├── users/
│   │   │   │   └── page.tsx
│   │   │   ├── properties/
│   │   │   │   └── page.tsx
│   │   │   ├── bookings/
│   │   │   │   └── page.tsx
│   │   │   ├── disputes/
│   │   │   │   └── page.tsx
│   │   │   └── analytics/
│   │   │       └── page.tsx
│   │   │
│   │   ├── api/                          # Next.js API routes (BFF)
│   │   │   ├── auth/
│   │   │   │   └── [...nextauth]/
│   │   │   ├── stripe/
│   │   │   │   └── webhook/
│   │   │   └── upload/
│   │   │       └── route.ts
│   │   │
│   │   ├── error.tsx                     # Global error boundary
│   │   ├── global-error.tsx              # Root error boundary
│   │   ├── not-found.tsx                 # Custom 404
│   │   ├── layout.tsx                    # RootLayout (fonts, providers)
│   │   └── sitemap.ts                    # Dynamic sitemap
│   │
│   ├── components/
│   │   ├── ui/                           # Primitive design system
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── Textarea.tsx
│   │   │   ├── Label.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Drawer.tsx
│   │   │   ├── Sheet.tsx
│   │   │   ├── Dialog.tsx
│   │   │   ├── Popover.tsx
│   │   │   ├── Tooltip.tsx
│   │   │   ├── DropdownMenu.tsx
│   │   │   ├── Avatar.tsx
│   │   │   ├── Skeleton.tsx
│   │   │   ├── Spinner.tsx
│   │   │   ├── Toast.tsx
│   │   │   ├── Icons.tsx
│   │   │   └── Typography.tsx
│   │   │
│   │   ├── animations/                   # Framer Motion wrappers
│   │   │   ├── FadeIn.tsx
│   │   │   ├── SlideUp.tsx
│   │   │   ├── ScaleIn.tsx
│   │   │   ├── Stagger.tsx
│   │   │   ├── Parallax.tsx
│   │   │   ├── PageTransition.tsx
│   │   │   └── AnimatedCounter.tsx
│   │   │
│   │   ├── layout/                       # Shared layout components
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── MobileNav.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Breadcrumbs.tsx
│   │   │   ├── SearchBar.tsx
│   │   │   └── CookieConsent.tsx
│   │   │
│   │   ├── auth/                         # Auth-related components
│   │   │   ├── LoginForm.tsx
│   │   │   ├── RegisterForm.tsx
│   │   │   ├── OAuthButtons.tsx
│   │   │   ├── ForgotPasswordForm.tsx
│   │   │   ├── ResetPasswordForm.tsx
│   │   │   └── ProtectedRoute.tsx
│   │   │
│   │   ├── properties/                   # Property components
│   │   │   ├── PropertyCard.tsx
│   │   │   ├── PropertyGrid.tsx
│   │   │   ├── PropertyHero.tsx
│   │   │   ├── PropertyInfo.tsx
│   │   │   ├── PropertyAmenities.tsx
│   │   │   ├── PropertyLocation.tsx
│   │   │   ├── PropertyHost.tsx
│   │   │   ├── PropertyReviews.tsx
│   │   │   ├── PropertyPolicies.tsx
│   │   │   ├── ImageGallery.tsx
│   │   │   ├── MapView.tsx
│   │   │   ├── BookingWidget.tsx
│   │   │   ├── PriceBreakdown.tsx
│   │   │   └── ShareButton.tsx
│   │   │
│   │   ├── search/                       # Search components
│   │   │   ├── SearchFilters.tsx
│   │   │   ├── SearchSidebar.tsx
│   │   │   ├── FilterChips.tsx
│   │   │   ├── DateRangePicker.tsx
│   │   │   ├── GuestSelector.tsx
│   │   │   ├── PriceRangeSlider.tsx
│   │   │   ├── MapSearch.tsx
│   │   │   ├── SearchResults.tsx
│   │   │   └── SearchSkeleton.tsx
│   │   │
│   │   ├── bookings/                     # Booking components
│   │   │   ├── BookingCard.tsx
│   │   │   ├── BookingTimeline.tsx
│   │   │   ├── BookingStatus.tsx
│   │   │   ├── CancelBookingModal.tsx
│   │   │   └── BookingSummary.tsx
│   │   │
│   │   ├── host/                         # Host dashboard components
│   │   │   ├── HostStats.tsx
│   │   │   ├── EarningsChart.tsx
│   │   │   ├── CalendarView.tsx
│   │   │   ├── PropertyWizard.tsx
│   │   │   ├── ReservationCard.tsx
│   │   │   └── ReviewResponse.tsx
│   │   │
│   │   ├── messaging/                    # Messaging components
│   │   │   ├── ConversationList.tsx
│   │   │   ├── ChatWindow.tsx
│   │   │   ├── MessageBubble.tsx
│   │   │   ├── MessageInput.tsx
│   │   │   └── ConversationHeader.tsx
│   │   │
│   │   ├── forms/                        # Form primitives
│   │   │   ├── FormField.tsx
│   │   │   ├── FormError.tsx
│   │   │   ├── PhoneInput.tsx
│   │   │   ├── ImageUpload.tsx
│   │   │   ├── LocationPicker.tsx
│   │   │   └── AmenitiesPicker.tsx
│   │   │
│   │   └── shared/                       # Shared business components
│   │       ├── UserMenu.tsx
│   │       ├── NotificationBell.tsx
│   │       ├── LanguageSwitcher.tsx
│   │       ├── CurrencySelector.tsx
│   │       ├── RatingStars.tsx
│   │       ├── ReviewCard.tsx
│   │       ├── PriceTag.tsx
│   │       ├── VerifiedBadge.tsx
│   │       ├── EmptyState.tsx
│   │       ├── ErrorState.tsx
│   │       ├── InfiniteScroll.tsx
│   │       ├── Pagination.tsx
│   │       └── SEOHead.tsx
│   │
│   ├── hooks/                            # Custom React hooks
│   │   ├── useAuth.ts
│   │   ├── useDebounce.ts
│   │   ├── useMediaQuery.ts
│   │   ├── useIntersectionObserver.ts
│   │   ├── useLocalStorage.ts
│   │   ├── useScrollPosition.ts
│   │   ├── useLockedBody.ts
│   │   ├── useOnClickOutside.ts
│   │   ├── useWindowSize.ts
│   │   ├── usePagination.ts
│   │   ├── useInfiniteScroll.ts
│   │   └── useGeolocation.ts
│   │
│   ├── lib/                              # Utilities
│   │   ├── api/
│   │   │   ├── client.ts                 # Axios/fetch wrapper
│   │   │   ├── auth.ts                   # Auth API calls
│   │   │   ├── properties.ts             # Property API calls
│   │   │   ├── bookings.ts               # Booking API calls
│   │   │   ├── search.ts                 # Search API calls
│   │   │   ├── messages.ts               # Messaging API calls
│   │   │   └── payments.ts               # Payment API calls
│   │   │
│   │   ├── query/                        # TanStack Query config
│   │   │   ├── queryClient.ts
│   │   │   ├── queryKeys.ts
│   │   │   ├── useProperties.ts
│   │   │   ├── useBookings.ts
│   │   │   ├── useSearch.ts
│   │   │   ├── useMessages.ts
│   │   │   └── useReviews.ts
│   │   │
│   │   ├── validation/                   # Zod schemas (shared)
│   │   │   ├── auth.ts
│   │   │   ├── property.ts
│   │   │   ├── booking.ts
│   │   │   └── review.ts
│   │   │
│   │   ├── utils/
│   │   │   ├── cn.ts                     # clsx + twMerge
│   │   │   ├── format.ts                 # Date, currency, number
│   │   │   ├── constants.ts
│   │   │   ├── errors.ts
│   │   │   └── validators.ts
│   │   │
│   │   └── i18n/
│   │       ├── config.ts
│   │       ├── dictionary.ts
│   │       └── useTranslation.ts
│   │
│   ├── stores/                           # Zustand stores
│   │   ├── auth.store.ts
│   │   ├── search.store.ts
│   │   ├── booking.store.ts
│   │   ├── ui.store.ts
│   │   └── user.store.ts
│   │
│   ├── providers/                        # React context providers
│   │   ├── AuthProvider.tsx
│   │   ├── QueryProvider.tsx
│   │   ├── ThemeProvider.tsx
│   │   ├── ToastProvider.tsx
│   │   └── SocketProvider.tsx
│   │
│   ├── services/                         # Business services
│   │   ├── auth.service.ts
│   │   ├── property.service.ts
│   │   ├── booking.service.ts
│   │   ├── payment.service.ts
│   │   ├── search.service.ts
│   │   ├── message.service.ts
│   │   └── upload.service.ts
│   │
│   ├── types/                            # TypeScript types
│   │   ├── api.ts
│   │   ├── auth.ts
│   │   ├── property.ts
│   │   ├── booking.ts
│   │   ├── user.ts
│   │   ├── message.ts
│   │   ├── search.ts
│   │   └── common.ts
│   │
│   ├── middleware.ts                     # Next.js middleware (auth)
│   └── instrumentation.ts               # OpenTelemetry / monitoring
│
├── tailwind.config.ts
├── next.config.ts
├── tsconfig.json
├── package.json
└── postcss.config.js
```

---

## 2. Routing Architecture

### Route Groups & Layout Hierarchy

```
┌─────────────────────────────────────────────────────────┐
│                     RootLayout                          │
│  • <html> <body>                                        │
│  • Fonts (Satoshi + Chillax via next/font)               │
│  • Providers: Auth, Query, Theme, Toast, Socket         │
│  • Metadata: global SEO, manifest, favicon              │
│  • <Toaster />                                          │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  (public)                           (guest-dashboard)  │
│  ┌──────────────────────┐          ┌──────────────────┐│
│  │ PublicLayout         │          │ DashboardLayout   ││
│  │ • MinimalHeader      │          │ • Sidebar         ││
│  │ • Footer             │          │ • Header          ││
│  │ • MaxWidth container │          │ • Breadcrumbs     ││
│  │                      │          │ • MobileNav       ││
│  │ / (landing)          │          │ /bookings         ││
│  │ /search              │          │ /trips            ││
│  │ /properties/[slug]   │          │ /wishlists        ││
│  │ /auth/*              │          │ /messages         ││
│  └──────────────────────┘          │ /profile          ││
│                                     └──────────────────┘│
│                                                         │
│  (host)                              (admin)            │
│  ┌──────────────────────┐          ┌──────────────────┐│
│  │ HostLayout           │          │ AdminLayout       ││
│  │ • HostSidebar        │          │ • AdminSidebar    ││
│  │ • HostHeader         │          │ • AdminHeader     ││
│  │ • Stat cards         │          │ • DataTable       ││
│  │                      │          │                   ││
│  │ /host/dashboard      │          │ /admin/users      ││
│  │ /host/properties/*   │          │ /admin/properties ││
│  │ /host/reservations   │          │ /admin/bookings   ││
│  │ /host/earnings       │          │ /admin/disputes   ││
│  │ /host/reviews        │          │ /admin/analytics  ││
│  └──────────────────────┘          └──────────────────┘│
└─────────────────────────────────────────────────────────┘
```

### Middleware Auth Protection

```typescript
// src/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const publicRoutes = [
  '/',
  '/search',
  '/properties',
  '/auth/login',
  '/auth/register',
  '/auth/callback',
  '/api',
  '/_next',
  '/images',
  '/fonts',
  '/favicon.ico',
];

const guestRoutes = ['/bookings', '/trips', '/wishlists', '/messages', '/profile'];
const hostRoutes = ['/host'];
const adminRoutes = ['/admin'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('accessToken')?.value;

  // Allow public routes
  if (publicRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Protected routes require auth
  if (!token) {
    const loginUrl = new URL('/auth/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Token validation via edge decode (no verification, just structure)
  const payload = decodeJwt(token);
  if (!payload) {
    const loginUrl = new URL('/auth/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Role-based access
  if (adminRoutes.some((r) => pathname.startsWith(r)) && payload.role !== 'ADMIN' && payload.role !== 'SUPER_ADMIN') {
    return NextResponse.redirect(new URL('/', request.url));
  }

  if (hostRoutes.some((r) => pathname.startsWith(r)) && payload.role === 'GUEST') {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

function decodeJwt(token: string): { sub: string; role: string } | null {
  try {
    const payload = token.split('.')[1];
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
```

---

## 3. Design System (Luxury UI)

### Design Tokens

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // ─── Luxury Color Palette ───────────────────
      colors: {
        brand: {
          50: '#f5f3f0',
          100: '#e8e3db',
          200: '#d1c8b7',
          300: '#b9ac93',
          400: '#a2916f',
          500: '#8b764b',  // Primary gold/sand
          600: '#6f5e3c',
          700: '#53472d',
          800: '#382f1e',
          900: '#1c180f',
        },
        surface: {
          white: '#ffffff',
          50: '#fafaf9',
          100: '#f5f5f4',
          200: '#e7e5e4',
          300: '#d6d3d1',
          400: '#a8a29e',
          500: '#78716c',
          600: '#57534e',
          700: '#44403c',
          800: '#292524',
          900: '#1c1917',
        },
        accent: {
          gold: '#c9a96e',
          sand: '#d4c4a8',
          ivory: '#fffff0',
          charcoal: '#2c2c2c',
        },
      },

      // ─── Typography ─────────────────────────────
      fontFamily: {
        sans: ['var(--font-satoshi)', 'system-ui', 'sans-serif'],
        display: ['var(--font-chillax)', 'var(--font-satoshi)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display-xl': ['4.5rem', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-lg': ['3.75rem', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-md': ['3rem', { lineHeight: '1.15', letterSpacing: '-0.01em', fontWeight: '600' }],
        'display-sm': ['2.25rem', { lineHeight: '1.2', letterSpacing: '-0.01em', fontWeight: '600' }],
        'heading-xl': ['1.875rem', { lineHeight: '1.3', fontWeight: '600' }],
        'heading-lg': ['1.5rem', { lineHeight: '1.35', fontWeight: '600' }],
        'heading-md': ['1.25rem', { lineHeight: '1.4', fontWeight: '600' }],
        'body-lg': ['1.125rem', { lineHeight: '1.6' }],
        'body-md': ['1rem', { lineHeight: '1.6' }],
        'body-sm': ['0.875rem', { lineHeight: '1.5' }],
        caption: ['0.75rem', { lineHeight: '1.5' }],
      },

      // ─── Spacing ───────────────────────────────
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '30': '7.5rem',
        '44': '11rem',
      },

      // ─── Border Radius ──────────────────────────
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem,
        '4xl': '2rem',
      },

      // ─── Shadows (luxury subtle) ────────────────
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
        'elevated': '0 20px 40px -12px rgba(0, 0, 0, 0.12)',
        'card': '0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.1)',
        'card-hover': '0 10px 30px -10px rgba(0, 0, 0, 0.15)',
        'modal': '0 40px 80px -20px rgba(0, 0, 0, 0.25)',
      },

      // ─── Animations ────────────────────────────
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'scale-in': 'scaleIn 0.3s ease-out',
        'shimmer': 'shimmer 2s infinite linear',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
```

### UI Component Architecture

```typescript
// src/components/ui/Button.tsx
'use client';

import { forwardRef, ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';
import { motion } from 'framer-motion';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 shadow-soft',
        secondary: 'bg-surface-100 text-surface-900 hover:bg-surface-200 active:bg-surface-300',
        outline: 'border-2 border-surface-300 text-surface-700 hover:border-brand-500 hover:text-brand-600',
        ghost: 'text-surface-600 hover:bg-surface-100 hover:text-surface-900',
        danger: 'bg-red-500 text-white hover:bg-red-600',
        'luxury': 'bg-accent-gold text-white hover:bg-brand-600 shadow-elevated',
      },
      size: {
        sm: 'h-9 px-4 text-body-sm',
        md: 'h-11 px-6 text-body-md',
        lg: 'h-13 px-8 text-body-lg',
        xl: 'h-14 px-10 text-heading-md',
      },
      fullWidth: {
        true: 'w-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, fullWidth, children, ...props }, ref) => {
    return (
      <motion.button
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        className={cn(buttonVariants({ variant, size, fullWidth, className }))}
        ref={ref}
        {...props}
      >
        {children}
      </motion.button>
    );
  },
);

Button.displayName = 'Button';
```

```typescript
// src/components/ui/Card.tsx
import { cn } from '@/lib/utils/cn';
import { motion, type HTMLMotionProps } from 'framer-motion';

interface CardProps extends HTMLMotionProps<'div'> {
  variant?: 'default' | 'elevated' | 'interactive';
}

export function Card({
  className,
  variant = 'default',
  children,
  ...props
}: CardProps) {
  const variants = {
    default: 'bg-white border border-surface-200 rounded-2xl shadow-soft',
    elevated: 'bg-white rounded-2xl shadow-elevated',
    interactive:
      'bg-white border border-surface-200 rounded-2xl shadow-card hover:shadow-card-hover hover:-translate-y-0.5 cursor-pointer transition-all duration-300',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      className={cn(variants[variant], className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}
```

---

## 4. API Integration Architecture

### API Client

```typescript
// src/lib/api/client.ts
'use client';

import { apiConfig } from './config';

type RequestOptions = {
  headers?: Record<string, string>;
  cache?: RequestCache;
  next?: { revalidate?: number; tags?: string[] };
};

class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function refreshTokens(): Promise<boolean> {
  try {
    const res = await fetch(`${apiConfig.baseUrl}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: getRefreshToken() }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    setTokens(data.accessToken, data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit & RequestOptions = {},
): Promise<T> {
  const url = `${apiConfig.baseUrl}${endpoint}`;
  const accessToken = getAccessToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers,
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  };

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  // Auto-refresh on 401
  if (res.status === 401 && accessToken) {
    const refreshed = await refreshTokens();
    if (refreshed) {
      headers.Authorization = `Bearer ${getAccessToken()}`;
      const retryRes = await fetch(url, {
        ...options,
        headers,
        credentials: 'include',
      });
      if (retryRes.ok) return retryRes.json();
    }
    // Redirect to login if refresh failed
    if (typeof window !== 'undefined') {
      window.location.href = '/auth/login';
    }
    throw new ApiError(401, 'UNAUTHORIZED', 'Session expirée');
  }

  const data = await res.json();

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error?.code || 'UNKNOWN',
      data?.error?.message || 'Une erreur est survenue',
      data?.error?.details,
    );
  }

  return data.data !== undefined ? data.data : data;
}

// Convenience methods
export const api = {
  get: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { method: 'GET', ...options }),

  post: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    request<T>(endpoint, { method: 'POST', body: body ? JSON.stringify(body) : undefined, ...options }),

  patch: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    request<T>(endpoint, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined, ...options }),

  delete: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>(endpoint, { method: 'DELETE', ...options }),

  upload: <T>(endpoint: string, formData: FormData) =>
    request<T>(endpoint, {
      method: 'POST',
      body: formData,
      headers: {}, // Let browser set multipart boundary
    }),
};

// Token storage helpers
function getAccessToken(): string | null {
  if (typeof document === 'undefined') return null;
  return document.cookie
    .split('; ')
    .find((row) => row.startsWith('accessToken='))
    ?.split('=')[1] || null;
}

function getRefreshToken(): string | null {
  if (typeof document === 'undefined') return null;
  return document.cookie
    .split('; ')
    .find((row) => row.startsWith('refreshToken='))
    ?.split('=')[1] || null;
}

function setTokens(accessToken: string, refreshToken: string) {
  // Set via server-side response (cookies httpOnly)
  // Client-side can't set httpOnly — rely on server response
}

// Loading states
export function getLoadingState() {
  let count = 0;
  const listeners = new Set<(loading: boolean) => void>();

  return {
    start: () => {
      count++;
      listeners.forEach((l) => l(true));
    },
    end: () => {
      count = Math.max(0, count - 1);
      if (count === 0) listeners.forEach((l) => l(false));
    },
    subscribe: (listener: (loading: boolean) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get isLoading() {
      return count > 0;
    },
  };
}

export { ApiError };
```

### TanStack Query Integration

```typescript
// src/lib/query/queryClient.ts
import { QueryClient } from '@tanstack/react-query';

let queryClient: QueryClient | null = null;

export function getQueryClient() {
  if (!queryClient) {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 60 * 1000,          // 1 min before refetch
          gcTime: 5 * 60 * 1000,         // 5 min in cache
          retry: 2,
          retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
          refetchOnWindowFocus: false,
          refetchOnReconnect: true,
        },
        mutations: {
          retry: 1,
        },
      },
    });
  }
  return queryClient;
}
```

```typescript
// src/lib/query/queryKeys.ts
export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
    session: ['auth', 'session'] as const,
  },
  properties: {
    all: ['properties'] as const,
    detail: (slug: string) => ['properties', slug] as const,
    detailById: (id: string) => ['properties', 'id', id] as const,
    host: (hostId: string) => ['properties', 'host', hostId] as const,
    my: ['properties', 'my'] as const,
  },
  search: {
    results: (params: Record<string, unknown>) => ['search', params] as const,
    suggestions: (query: string) => ['search', 'suggestions', query] as const,
  },
  bookings: {
    all: ['bookings'] as const,
    detail: (id: string) => ['bookings', id] as const,
    guest: (status?: string) => ['bookings', 'guest', status] as const,
    host: (status?: string) => ['bookings', 'host', status] as const,
  },
  reviews: {
    property: (propertyId: string) => ['reviews', 'property', propertyId] as const,
    user: (userId: string) => ['reviews', 'user', userId] as const,
  },
  messages: {
    conversations: ['messages', 'conversations'] as const,
    conversation: (id: string) => ['messages', 'conversations', id] as const,
  },
  notifications: {
    all: ['notifications'] as const,
  },
  users: {
    profile: (id: string) => ['users', id] as const,
    me: ['users', 'me'] as const,
  },
};
```

```typescript
// src/lib/query/useProperties.ts
import { useQuery, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { queryKeys } from './queryKeys';
import type { Property, PropertyDetail, SearchParams, PaginatedResult } from '@/types/property';

// ─── HOOKS ──────────────────────────────────────────

export function useProperty(slug: string) {
  return useSuspenseQuery({
    queryKey: queryKeys.properties.detail(slug),
    queryFn: () => api.get<PropertyDetail>(`/properties/${slug}`),
    staleTime: 5 * 60 * 1000,
  });
}

export function usePropertyById(id: string) {
  return useQuery({
    queryKey: queryKeys.properties.detailById(id),
    queryFn: () => api.get<PropertyDetail>(`/properties/id/${id}`),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}

export function useSearch(params: SearchParams) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });

  return useQuery({
    queryKey: queryKeys.search.results(params),
    queryFn: () =>
      api.get<PaginatedResult<Property>>(
        `/search?${searchParams.toString()}`,
        { cache: 'force-cache', next: { revalidate: 30 } },
      ),
    staleTime: 30 * 1000,
    placeholderData: (previousData) => previousData,
  });
}

export function useMyProperties() {
  return useQuery({
    queryKey: queryKeys.properties.my,
    queryFn: () => api.get<Property[]>('/properties/my'),
  });
}

// ─── MUTATIONS ──────────────────────────────────────

export function useCreateProperty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => api.post('/properties', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.properties.my });
      queryClient.invalidateQueries({ queryKey: queryKeys.properties.all });
    },
  });
}

export function useUpdateProperty(propertyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => api.patch(`/properties/${propertyId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.properties.detailById(propertyId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.properties.my });
    },
  });
}

export function usePublishProperty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (propertyId: string) => api.post(`/properties/${propertyId}/publish`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.properties.all });
    },
  });
}
```

### Server Actions (for forms)

```typescript
// src/lib/api/actions/auth.ts
'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api } from '@/lib/api/client';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function loginAction(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const error = await res.json();
    return { error: error.error?.message || 'Erreur de connexion' };
  }

  const data = await res.json();
  const cookieStore = await cookies();

  cookieStore.set('accessToken', data.accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 15 * 60, // 15 min
    path: '/',
  });

  cookieStore.set('refreshToken', data.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: '/api/v1/auth/refresh',
  });

  redirect('/');
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete('accessToken');
  cookieStore.delete('refreshToken');
  redirect('/');
}
```

---

## 5. Auth Flow

### Auth Provider

```typescript
// src/providers/AuthProvider.tsx
'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api/client';
import { queryKeys } from '@/lib/query/queryKeys';
import { useAuthStore } from '@/stores/auth.store';
import type { User } from '@/types/user';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isHost: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { setUser, clearUser, user: storeUser } = useAuthStore();

  const { data: user, isLoading, isError } = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: () => api.get<User>('/users/me'),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (user) setUser(user);
    if (isError) clearUser();
  }, [user, isError, setUser, clearUser]);

  const login = async (email: string, password: string) => {
    const result = await api.post<{ user: User; accessToken: string; refreshToken: string }>(
      '/auth/login',
      { email, password },
    );
    setUser(result.user);
    queryClient.setQueryData(queryKeys.auth.me, result.user);
  };

  const register = async (data: RegisterData) => {
    const result = await api.post<{ user: User }>('/auth/register', data);
    setUser(result.user);
    queryClient.setQueryData(queryKeys.auth.me, result.user);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {}
    clearUser();
    queryClient.clear();
  };

  return (
    <AuthContext.Provider
      value={{
        user: storeUser || user || null,
        isLoading,
        isAuthenticated: !!user,
        isHost: user?.role === 'HOST' || user?.role === 'ADMIN',
        isAdmin: user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN',
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
```

### Zustand Auth Store

```typescript
// src/stores/auth.store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types/user';

interface AuthState {
  user: User | null;
  isHydrated: boolean;
  setUser: (user: User) => void;
  updateUser: (partial: Partial<User>) => void;
  clearUser: () => void;
  setHydrated: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isHydrated: false,

      setUser: (user) => set({ user, isHydrated: true }),
      updateUser: (partial) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...partial } : null,
        })),
      clearUser: () => set({ user: null, isHydrated: true }),
      setHydrated: () => set({ isHydrated: true }),
    }),
    {
      name: 'auth-store',
      partialize: (state) => ({ user: state.user }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    },
  ),
);
```

---

## 6. Search Architecture

### Search Store (Zustand)

```typescript
// src/stores/search.store.ts
import { create } from 'zustand';
import type { SearchFilters } from '@/types/search';

interface SearchState {
  // Current search parameters
  query: string;
  city: string;
  checkIn: Date | null;
  checkOut: Date | null;
  guests: number;
  filters: SearchFilters;

  // UI state
  isFilterOpen: boolean;
  viewMode: 'grid' | 'list' | 'map';
  isSearching: boolean;

  // Actions
  setQuery: (query: string) => void;
  setCity: (city: string) => void;
  setDates: (checkIn: Date | null, checkOut: Date | null) => void;
  setGuests: (guests: number) => void;
  setFilters: (filters: Partial<SearchFilters>) => void;
  resetFilters: () => void;
  toggleFilter: () => void;
  setViewMode: (mode: 'grid' | 'list' | 'map') => void;
  getSearchParams: () => URLSearchParams;
}

const defaultFilters: SearchFilters = {
  minPrice: undefined,
  maxPrice: undefined,
  propertyType: undefined,
  amenities: [],
  instantBook: false,
  superhost: false,
  sort: 'popular',
};

export const useSearchStore = create<SearchState>((set, get) => ({
  query: '',
  city: '',
  checkIn: null,
  checkOut: null,
  guests: 1,
  filters: defaultFilters,

  isFilterOpen: false,
  viewMode: 'grid',
  isSearching: false,

  setQuery: (query) => set({ query }),
  setCity: (city) => set({ city }),
  setDates: (checkIn, checkOut) => set({ checkIn, checkOut }),
  setGuests: (guests) => set({ guests }),
  setFilters: (filters) => set((s) => ({ filters: { ...s.filters, ...filters } })),
  resetFilters: () => set({ filters: defaultFilters }),
  toggleFilter: () => set((s) => ({ isFilterOpen: !s.isFilterOpen })),
  setViewMode: (viewMode) => set({ viewMode }),

  getSearchParams: () => {
    const state = get();
    const params = new URLSearchParams();
    if (state.city) params.set('city', state.city);
    if (state.checkIn) params.set('checkIn', state.checkIn.toISOString().split('T')[0]);
    if (state.checkOut) params.set('checkOut', state.checkOut.toISOString().split('T')[0]);
    if (state.guests > 1) params.set('guests', String(state.guests));
    if (state.filters.minPrice) params.set('minPrice', String(state.filters.minPrice));
    if (state.filters.maxPrice) params.set('maxPrice', String(state.filters.maxPrice));
    if (state.filters.propertyType) params.set('propertyType', state.filters.propertyType);
    if (state.filters.amenities?.length) params.set('amenities', state.filters.amenities.join(','));
    if (state.filters.instantBook) params.set('instantBook', 'true');
    if (state.filters.sort && state.filters.sort !== 'popular') params.set('sort', state.filters.sort);
    return params;
  },
}));
```

### Search Page Component

```typescript
// src/app/(public)/search/page.tsx
import { Suspense } from 'react';
import { SearchResults } from '@/components/search/SearchResults';
import { SearchSidebar } from '@/components/search/SearchSidebar';
import { SearchFilters } from '@/components/search/SearchFilters';
import { SearchSkeleton } from '@/components/search/SearchSkeleton';

interface SearchPageProps {
  searchParams: Promise<{
    city?: string;
    checkIn?: string;
    checkOut?: string;
    guests?: string;
    minPrice?: string;
    maxPrice?: string;
    propertyType?: string;
    amenities?: string;
    sort?: string;
    page?: string;
  }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-8">
      {/* Persistent filter bar */}
      <SearchFilters />

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[320px_1fr]">
        {/* Sidebar filters (desktop) */}
        <aside className="hidden lg:block">
          <SearchSidebar />
        </aside>

        {/* Results */}
        <main>
          <Suspense fallback={<SearchSkeleton />}>
            <SearchResults searchParams={params} />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
```

### Luxury Property Card

```typescript
// src/components/properties/PropertyCard.tsx
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { RatingStars } from '@/components/shared/RatingStars';
import { FavoriteButton } from '@/components/properties/FavoriteButton';
import type { Property } from '@/types/property';

interface PropertyCardProps {
  property: Property;
  priority?: boolean;
}

export function PropertyCard({ property, priority = false }: PropertyCardProps) {
  const coverImage = property.media?.[0]?.url || '/images/placeholder.jpg';

  return (
    <Link href={`/properties/${property.slug}`} className="group block">
      <Card variant="interactive" className="overflow-hidden">
        {/* Image container */}
        <div className="relative aspect-[4/3] overflow-hidden rounded-t-2xl">
          <Image
            src={coverImage}
            alt={property.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            priority={priority}
          />
          <FavoriteButton
            propertyId={property.id}
            className="absolute right-3 top-3"
          />

          {/* Superhost badge */}
          {property.owner?.isSuperhost && (
            <Badge variant="luxury" className="absolute left-3 top-3">
              Superhost
            </Badge>
          )}

          {/* Price overlay */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
            <p className="text-white">
              <span className="text-heading-md font-semibold">
                {formatCurrency(property.basePrice)}
              </span>
              <span className="text-body-sm"> / nuit</span>
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-2 p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-caption uppercase tracking-wider text-surface-500">
                {property.city}, {property.country}
              </p>
              <h3 className="text-heading-md text-surface-900 line-clamp-1">
                {property.title}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <RatingStars rating={property.ratingAvg || 0} />
            <span className="text-body-sm text-surface-500">
              {property.reviewCount} avis
            </span>
          </div>

          <div className="flex items-center gap-3 text-body-sm text-surface-500">
            <span>{property.bedrooms} ch.</span>
            <span>·</span>
            <span>{property.beds} lit{property.beds > 1 ? 's' : ''}</span>
            <span>·</span>
            <span>{property.maxGuests} voy.</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('fr-SN', {
    style: 'currency',
    currency: 'XOF',
    maximumFractionDigits: 0,
  }).format(amount);
}
```

---

## 7. State Management Strategy

### Zustand Stores

| Store | Purpose | Persist | Updates |
|---|---|---|---|
| `auth.store` | Current user, tokens | ✅ localStorage | On login/logout/refresh |
| `search.store` | Search filters, view mode | ❌ | On filter change |
| `booking.store` | Current booking flow (dates, guests, pricing) | ❌ | On wizard step |
| `ui.store` | Sidebar, modals, theme, toasts | ✅ localStorage | On user action |

```typescript
// src/stores/ui.store.ts
import { create } from 'zustand';

interface UIState {
  // Sidebar
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  closeSidebar: () => void;

  // Mobile
  isMobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;

  // Theme
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // Loading (global)
  globalLoading: boolean;
  setGlobalLoading: (loading: boolean) => void;

  // Toast queue
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

type Toast = {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
};

export const useUIStore = create<UIState>((set) => ({
  isSidebarOpen: false,
  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  closeSidebar: () => set({ isSidebarOpen: false }),

  isMobileNavOpen: false,
  setMobileNavOpen: (open) => set({ isMobileNavOpen: open }),

  theme: 'light',
  toggleTheme: () =>
    set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),

  globalLoading: false,
  setGlobalLoading: (loading) => set({ globalLoading: loading }),

  toasts: [],
  addToast: (toast) =>
    set((s) => ({
      toasts: [...s.toasts, { ...toast, id: crypto.randomUUID() }],
    })),
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
```

### TanStack Query vs Zustand

```
┌─────────────────────────────────────────────────────┐
│                  STATE HIERARCHY                     │
├─────────────┬───────────────────┬───────────────────┤
│  Server     │  Client Global    │  Client Local     │
│  State      │  State            │  State            │
├─────────────┼───────────────────┼───────────────────┤
│ Properties  │  Auth (user)      │  Form inputs      │
│ Bookings    │  UI preferences   │  Dropdown open    │
│ Users       │  Search filters   │  Scroll position  │
│ Reviews     │  Theme            │  Animation state  │
│ Messages    │  Cart/booking     │  Accordion state  │
│ Payments    │  Toast queue      │  Hover state      │
├─────────────┼───────────────────┼───────────────────┤
│ TanStack    │  Zustand          │  useState /       │
│ Query       │  (persist)        │  useReducer       │
└─────────────┴───────────────────┴───────────────────┘
```

---

## 8. Performance Optimization

### Strategy Matrix

| Technique | Application | Impact |
|---|---|---|
| **RSC (React Server Components)** | Property detail, search results listing, landing page | -70% JS bundle |
| **Streaming SSR** | Search results via `Suspense` boundaries | Perceived load -50% |
| **Image Optimization** | `next/image` with WebP, blurHash placeholders, lazy loading | LCP < 1.5s |
| **Font Optimization** | `next/font` with `display=swap`, subset, preload | CLS = 0 |
| **Code Splitting** | Route segments, dynamic imports for heavy components (Map, Calendar) | -40% initial JS |
| **ISR (Incremental Static Regeneration)** | Landing page, popular destinations, static property pages | TTFB < 100ms |
| **Prefetching** | `prefetch={true}` on nearby links, `React.cache()` for data | Instant navigation |
| **Bundle Analysis** | `@next/bundle-analyzer`, dynamic imports for `framer-motion` | Bundle < 150KB |
| **CDN** | Vercel Edge Network, `stale-while-revalidate` cache headers | Global TTFB < 50ms |
| **Tree Shaking** | Barrel exports disabled, direct imports only | -15% bundle |

### Component Rendering Strategy

```typescript
// ─── RSC (Server) ───────────────────────────────
// Property detail — most data fetched on server
// src/app/(public)/properties/[slug]/page.tsx
export default async function PropertyDetailPage({ params }: { params: { slug: string } }) {
  const property = await getProperty(params.slug);

  return (
    <>
      <PropertyHero images={property.media} />
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-12">
        <div>
          <PropertyInfo property={property} />
          <PropertyAmenities amenities={property.amenities} />
          <PropertyLocation location={property.location} />
          <PropertyReviews reviews={property.reviews} />
          <PropertyHost host={property.owner} />
        </div>
        <aside className="sticky top-24">
          <Suspense fallback={<BookingSkeleton />}>
            <BookingWidget propertyId={property.id} />
          </Suspense>
        </aside>
      </div>
    </>
  );
}

// ─── Client (interactive) ────────────────────────
// Booking widget needs client for date picking, price calculation
// src/components/properties/BookingWidget.tsx
'use client';

import { useState } from 'react';
import { DateRangePicker } from '@/components/search/DateRangePicker';
import { GuestSelector } from '@/components/search/GuestSelector';
import { Button } from '@/components/ui/Button';

export function BookingWidget({ propertyId }: { propertyId: string }) {
  const [checkIn, setCheckIn] = useState<Date | null>(null);
  const [checkOut, setCheckOut] = useState<Date | null>(null);
  const [guests, setGuests] = useState(1);

  return (
    <Card className="sticky top-24 p-6">
      <PriceBreakdown propertyId={propertyId} checkIn={checkIn} checkOut={checkOut} />
      <DateRangePicker
        checkIn={checkIn}
        checkOut={checkOut}
        onChange={(in, out) => { setCheckIn(in); setCheckOut(out); }}
      />
      <GuestSelector value={guests} onChange={setGuests} max={16} />
      <Button variant="luxury" size="lg" fullWidth className="mt-4">
        Réserver
      </Button>
    </Card>
  );
}

// ─── Dynamic Import (heavy component) ────────────
const MapView = dynamic(() => import('@/components/properties/MapView'), {
  loading: () => <MapSkeleton />,
  ssr: false, // Map libraries are client-only
});
```

### Caching Strategy

```typescript
// next.config.ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // ─── Image Optimization ─────────────────
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 1080, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      { protocol: 'https', hostname: '**.amazonaws.com' },
      { protocol: 'https', hostname: '**.cloudfront.net' },
      { protocol: 'https', hostname: 'localhost' },
    ],
  },

  // ─── Caching ────────────────────────────
  async headers() {
    return [
      {
        source: '/images/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/fonts/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/api/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
        ],
      },
    ];
  },

  // ─── Experimental ────────────────────────
  experimental: {
    optimizePackageImports: ['framer-motion', 'lucide-react', 'date-fns'],
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },

  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
};
```

### Prefetching Strategy

```typescript
// src/components/properties/PropertyGrid.tsx
'use client';

import { useRouter } from 'next/navigation';
import { PropertyCard } from './PropertyCard';
import type { Property } from '@/types/property';

export function PropertyGrid({ properties }: { properties: Property[] }) {
  const router = useRouter();

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {properties.map((property, i) => (
        <div
          key={property.id}
          onMouseEnter={() => {
            // Prefetch on hover — instant navigation
            router.prefetch(`/properties/${property.slug}`);
          }}
        >
          <PropertyCard property={property} priority={i < 4} />
        </div>
      ))}
    </div>
  );
}
```

---

## 9. SEO Strategy

### Metadata Architecture

```typescript
// src/app/layout.tsx (Root)
import type { Metadata } from 'next';
import { Satoshi, Chillax } from './fonts';

export const metadata: Metadata = {
  title: {
    template: '%s | Réservation.app',
    default: 'Réservation.app — Locations de luxe au Sénégal',
  },
  description:
    'Découvrez les plus beaux hébergements de luxe au Sénégal. Villas, appartements et maisons d\'hôtes sélectionnés pour vous.',
  keywords: ['location sénégal', 'villa luxe', 'appartement dakar', 'hébergement touristique', 'réservation'],
  authors: [{ name: 'Réservation.app' }],
  openGraph: {
    type: 'website',
    locale: 'fr_SN',
    siteName: 'Réservation.app',
    images: [{ url: '/images/og-default.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: 'https://reservation.app',
    languages: {
      'fr': '/',
      'en': '/en',
    },
  },
};

// ─── Dynamic metadata per page ────────────────
// src/app/(public)/properties/[slug]/page.tsx
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const property = await getProperty(params.slug);

  return {
    title: `${property.title} — ${property.city}`,
    description: property.description.slice(0, 155),
    openGraph: {
      title: `${property.title} — Réservation.app`,
      description: property.description.slice(0, 155),
      images: [
        { url: property.media[0]?.url || '/images/og-default.jpg', width: 1200, height: 630 },
      ],
    },
    alternates: {
      canonical: `https://reservation.app/properties/${property.slug}`,
    },
  };
}

// ─── JSON-LD Structured Data ──────────────────
// src/components/properties/PropertyStructuredData.tsx
export function PropertyStructuredData({ property }: { property: PropertyDetail }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: property.title,
    description: property.description,
    image: property.media.map((m) => m.url),
    address: {
      '@type': 'PostalAddress',
      addressLocality: property.city,
      addressCountry: property.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: property.lat,
      longitude: property.lng,
    },
    priceRange: `${property.basePrice} XOF`,
    numberOfRooms: property.bedrooms,
    amenityFeature: property.amenities.map((a) => ({
      '@type': 'LocationFeatureSpecification',
      name: a.amenity.name,
    })),
    review: property.reviews?.map((r) => ({
      '@type': 'Review',
      reviewRating: { '@type': 'Rating', ratingValue: r.overallRating },
      author: { '@type': 'Person', name: r.author.profile.firstName },
      reviewBody: r.comment,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
```

---

## 10. Dashboard Architecture

### Layout Structure

```typescript
// src/app/(guest-dashboard)/layout.tsx
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-[1440px]">
      {/* Desktop sidebar */}
      <DashboardSidebar />

      {/* Main content */}
      <div className="flex-1 lg:ml-72">
        <DashboardHeader />
        <main className="px-4 py-8 lg:px-8">{children}</main>
      </div>

      {/* Mobile nav */}
      <MobileNav />
    </div>
  );
}
```

### Host Dashboard

```typescript
// src/app/(host)/dashboard/page.tsx
export default async function HostDashboardPage() {
  const [stats, recentBookings, earnings] = await Promise.all([
    getHostStats(),
    getRecentReservations(),
    getMonthlyEarnings(),
  ]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-display-sm">Tableau de bord</h1>
        <p className="text-body-lg text-surface-500">
          Bienvenue sur votre espace hôte
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Revenus du mois" value={`${earnings.thisMonth.toLocaleString()} XOF`} trend={+15} />
        <StatCard label="Réservations" value={stats.activeBookings} trend={+3} />
        <StatCard label="Taux d'occupation" value={`${stats.occupancyRate}%`} trend={+5} />
        <StatCard label="Note moyenne" value={stats.averageRating.toFixed(1)} icon="star" />
      </div>

      {/* Earnings chart */}
      <Suspense fallback={<ChartSkeleton />}>
        <EarningsChart data={earnings.monthly} />
      </Suspense>

      {/* Recent reservations */}
      <div>
        <h2 className="text-heading-xl mb-4">Dernières réservations</h2>
        <div className="space-y-4">
          {recentBookings.map((booking) => (
            <ReservationCard key={booking.id} booking={booking} />
          ))}
        </div>
      </div>
    </div>
  );
}
```

---

## 11. Providers Hierarchy

```typescript
// src/app/layout.tsx (simplified)
import { Satoshi, Chillax } from './fonts';
import { AuthProvider } from '@/providers/AuthProvider';
import { QueryProvider } from '@/providers/QueryProvider';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { ToastProvider } from '@/providers/ToastProvider';
import { SocketProvider } from '@/providers/SocketProvider';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className={`${Satoshi.variable} ${Chillax.variable} font-sans antialiased bg-surface-white text-surface-900`}>
        <QueryProvider>
          <AuthProvider>
            <ThemeProvider>
              <SocketProvider>
                <ToastProvider>
                  {children}
                </ToastProvider>
              </SocketProvider>
            </ThemeProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
```

---

## 12. Résumé de l'Architecture

| Aspect | Décision | Justification |
|---|---|---|
| **Routing** | Route groups + layout nesting | 4 groupes: public, guest, host, admin |
| **UI System** | CVA + Tailwind + Framer Motion | Primitives variant-driven, animations luxe |
| **Data Fetching** | RSC par défaut, TanStack Query client | -70% JS, cache dédupliqué côté client |
| **Auth** | HttpOnly cookies + middleware | XSS-safe, vérification edge |
| **Search** | URL-based params + Zustand store | Partagé entre RSC et client, permaliens |
| **State** | Zustand (client global) + TanStack (server) | Séparation claire des responsabilités |
| **SEO** | generateMetadata + JSON-LD + sitemap | Structured data, OG images, i18n |
| **Performance** | ISR + Streaming + Image opt + Prefetch | LCP < 1.5s, instant navigation |
| **Animations** | Framer Motion + CSS transitions | Layout animations, page transitions, micro-interactions |
| **Forms** | React Hook Form + Zod | Validation partagée front/back |
| **Real-time** | Socket.IO (contexte Auth) | Messaging, notifications push |
| **i18n** | next-intl (future) | Fr/En, RSC-compatible |

---

*Document généré pour le projet reservation-app*  
*Winston — Architecte Système | 2026-05-14*

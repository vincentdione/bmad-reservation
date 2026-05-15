import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const publicRoutes = ['/login', '/register', '/properties', '/host', '/'];
const authRoutes = ['/login', '/register'];
const semiProtectedRoutes = ['/dashboard', '/reservations']; // Routes that allow no token but require client-side check

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('access_token')?.value;

  const isAuthRoute = authRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  const isPublicRoute = publicRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  const isSemiProtectedRoute = semiProtectedRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  const isStaticAsset = pathname.startsWith('/_next') || pathname.startsWith('/favicon') || pathname.includes('.');

  if (isStaticAsset) return NextResponse.next();

  if (isAuthRoute && token) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Semi-protected routes: allow passage even without token, client-side will enforce auth
  if (isSemiProtectedRoute) {
    return NextResponse.next();
  }

  if (!isPublicRoute && !token) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};

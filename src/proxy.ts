import { NextResponse } from 'next/server';
import type { NextFetchEvent, NextRequest } from 'next/server';
import {
  clerkFrontendApiProxy,
  clerkMiddleware,
} from '@clerk/nextjs/server';
import { getClerkEnvStatus } from '@/lib/clerk-env';

const clerkProxy = clerkMiddleware();

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!getClerkEnvStatus().canInitializeClerk) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  if (pathname === '/__clerk' || pathname.startsWith('/__clerk/')) {
    return clerkFrontendApiProxy(request);
  }

  return clerkProxy(request, event);
}

export const config = {
  matcher: [
    // Always proxy Clerk Frontend API and hosted UI/JS assets (auto-proxy on *.vercel.app)
    '/__clerk(.*)',
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};

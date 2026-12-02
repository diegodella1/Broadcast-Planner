import { NextResponse, type NextRequest } from 'next/server';

import { ADMIN_BOOTSTRAP_COOKIE, ADMIN_SESSION_COOKIE } from '@/lib/auth/auth-constants';
import { CSRF_COOKIE, INTERNAL_CSRF_HEADER } from '@/lib/auth/csrf-constants';

export function middleware(request: NextRequest) {
    if (
        process.env.REHEARSAL_MODE === 'true' &&
        !['localhost', '127.0.0.1'].includes(
            (request.headers.get('host') ?? '').split(':')[0] ?? '',
        )
    ) {
        const expected = process.env.REHEARSAL_ACCESS_TOKEN;
        const supplied = request.headers.get('authorization');

        if (!expected || supplied !== `Basic ${btoa(`rehearsal:${expected}`)}`) {
            return new NextResponse('Private rehearsal', {
                status: 401,
                headers: {
                    'WWW-Authenticate': 'Basic realm="Broadcast Planner rehearsal"',
                    'Cache-Control': 'no-store',
                },
            });
        }
    }
    const httpsRedirect = redirectPublicHttpToHttps(request);

    if (httpsRedirect) {
        return httpsRedirect;
    }
    const csrfResponse = rejectCrossSiteMutation(request);

    if (csrfResponse) {
        return withCsrfCookie(request, withSecurityHeaders(csrfResponse));
    }

    if (
        request.nextUrl.pathname === '/broadcast-planner' ||
        request.nextUrl.pathname.startsWith('/broadcast-planner/')
    ) {
        const url = request.nextUrl.clone();
        url.pathname = request.nextUrl.pathname.replace(/^\/broadcast-planner/, '') || '/';

        return withCsrfCookie(
            request,
            withSecurityHeaders(
                NextResponse.redirect(
                    publicRedirectUrl(request, `${url.pathname}${url.search}`),
                    308,
                ),
            ),
        );
    }

    if (!isAdminProtectedPath(request.nextUrl.pathname)) {
        return withSecurityHeaders(nextWithCsrfHeader(request));
    }
    const expected = process.env.ADMIN_BOOTSTRAP_TOKEN;

    if (!expected) {
        if (shouldFailClosedForMissingAdminToken()) {
            return withCsrfCookie(
                request,
                withSecurityHeaders(
                    NextResponse.json(
                        { ok: false, error: 'Admin auth not configured' },
                        { status: 503 },
                    ),
                ),
            );
        }

        return withSecurityHeaders(nextWithCsrfHeader(request));
    }

    if (request.cookies.get(ADMIN_SESSION_COOKIE)?.value) {
        return withSecurityHeaders(nextWithCsrfHeader(request));
    }
    const actual = request.cookies.get(ADMIN_BOOTSTRAP_COOKIE)?.value;

    if (actual === expected) {
        return withSecurityHeaders(nextWithCsrfHeader(request));
    }
    const query = new URLSearchParams({
        return_to: `${request.nextUrl.pathname}${request.nextUrl.search}`,
    });

    return withCsrfCookie(
        request,
        withSecurityHeaders(
            NextResponse.redirect(publicRedirectUrl(request, `/admin/login?${query}`), 307),
        ),
    );
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

function publicRedirectUrl(request: NextRequest, path: string) {
    const origin =
        originFromEnv(process.env.APP_BASE_URL) ||
        originFromEnv(process.env.NEXT_PUBLIC_APP_BASE_URL);

    if (origin) {
        return new URL(path, origin);
    }
    const url = new URL(path, request.nextUrl.origin);
    url.host = request.headers.get('host') ?? request.nextUrl.host;
    url.protocol = requestIsHttps(request) ? 'https:' : 'http:';

    return url;
}

function redirectPublicHttpToHttps(request: NextRequest) {
    if (!['GET', 'HEAD'].includes(request.method)) {
        return null;
    }
    const host = request.headers.get('host') ?? request.nextUrl.host;
    const isHttps = requestIsHttps(request);
    const publicHttp =
        !isHttps &&
        !host.startsWith('localhost') &&
        !host.startsWith('127.0.0.1') &&
        !host.startsWith('0.0.0.0');

    if (!publicHttp) {
        return null;
    }
    const canonicalOrigin =
        originFromEnv(process.env.NEXT_PUBLIC_APP_BASE_URL) ||
        originFromEnv(process.env.APP_BASE_URL);
    const url = canonicalOrigin
        ? new URL(`${request.nextUrl.pathname}${request.nextUrl.search}`, canonicalOrigin)
        : request.nextUrl.clone();
    url.protocol = 'https:';

    if (!canonicalOrigin) {
        url.host = host.replace(/:3450$/, '');
    }

    return withSecurityHeaders(NextResponse.redirect(url, 308));
}

function requestIsHttps(request: NextRequest) {
    if (request.nextUrl.protocol === 'https:') {
        return true;
    }

    if (request.headers.get('x-forwarded-proto') === 'https') {
        return true;
    }

    return cfVisitorScheme(request) === 'https';
}

function cfVisitorScheme(request: NextRequest) {
    const cfVisitor = request.headers.get('cf-visitor');

    if (!cfVisitor) {
        return undefined;
    }

    try {
        const parsed = JSON.parse(cfVisitor) as { scheme?: string };

        return parsed.scheme;
    } catch {
        return undefined;
    }
}

function rejectCrossSiteMutation(request: NextRequest) {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
        return null;
    }
    const origin = request.headers.get('origin');
    const fetchSite = request.headers.get('sec-fetch-site');

    if (fetchSite === 'cross-site') {
        return NextResponse.json(
            { ok: false, error: 'Cross-site request denied' },
            { status: 403 },
        );
    }

    if (!origin) {
        return null;
    }

    if (origin === request.nextUrl.origin) {
        return null;
    }

    if (origin === originFromEnv(process.env.NEXT_PUBLIC_APP_BASE_URL)) {
        return null;
    }

    if (isLocalDevOrigin(origin) && isLocalDevOrigin(request.nextUrl.origin)) {
        return null;
    }

    return NextResponse.json({ ok: false, error: 'Invalid request origin' }, { status: 403 });
}

function isAdminProtectedPath(pathname: string) {
    if (pathname === '/admin/login') {
        return false;
    }

    return pathname.startsWith('/admin') || pathname === '/live';
}

function withSecurityHeaders(response: NextResponse) {
    response.headers.set('Content-Security-Policy', contentSecurityPolicy());
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

    return response;
}

function nextWithCsrfHeader(request: NextRequest) {
    const token = csrfTokenFor(request);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(INTERNAL_CSRF_HEADER, token);
    requestHeaders.set(
        'x-broadcast-planner-current-path',
        `${request.nextUrl.pathname}${request.nextUrl.search}`,
    );

    return withCsrfCookie(
        request,
        NextResponse.next({
            request: { headers: requestHeaders },
        }),
        token,
    );
}

function withCsrfCookie(
    request: NextRequest,
    response: NextResponse,
    token = csrfTokenFor(request),
) {
    if (!request.cookies.get(CSRF_COOKIE)?.value) {
        response.cookies.set(CSRF_COOKIE, token, {
            httpOnly: false,
            sameSite: 'lax',
            secure: isSecureCookie(),
            path: '/',
            maxAge: 60 * 60 * 12,
        });
    }

    return response;
}

function csrfTokenFor(request: NextRequest) {
    const existing = request.cookies.get(CSRF_COOKIE)?.value;

    if (existing && existing.length >= 32 && existing.length <= 128) {
        return existing;
    }

    return `${crypto.randomUUID()}${crypto.randomUUID()}`;
}

function isSecureCookie() {
    return (
        process.env.NODE_ENV === 'production' &&
        Boolean(process.env.NEXT_PUBLIC_APP_BASE_URL?.startsWith('https://'))
    );
}

function contentSecurityPolicy() {
    const appOrigin = originFromEnv(process.env.NEXT_PUBLIC_APP_BASE_URL);
    const frameAncestors = ["'self'", appOrigin].filter(Boolean).join(' ');
    const production = process.env.NODE_ENV === 'production';
    const imgSrc = ["'self'", 'data:', 'blob:', 'https:'];
    const mediaSrc = ["'self'", 'blob:', 'https:'];
    const connectSrc = ["'self'", 'https:', 'wss:'];
    const frameSrc = ["'self'", 'https://www.youtube.com', 'https://www.youtube-nocookie.com'];
    const scriptSrc = [
        "'self'",
        "'unsafe-inline'",
        'https://static.cloudflareinsights.com',
        'https://www.youtube.com',
    ];

    if (!production) {
        imgSrc.push('http:');
        mediaSrc.push('http:');
        connectSrc.push('http:', 'ws:');
        scriptSrc.push("'unsafe-eval'");
    }

    return [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "form-action 'self'",
        `frame-ancestors ${frameAncestors}`,
        `img-src ${imgSrc.join(' ')}`,
        `media-src ${mediaSrc.join(' ')}`,
        `connect-src ${connectSrc.join(' ')}`,
        `frame-src ${frameSrc.join(' ')}`,
        `script-src ${scriptSrc.join(' ')}`,
        "style-src 'self' 'unsafe-inline'",
        ...(production ? ['upgrade-insecure-requests'] : []),
    ].join('; ');
}

function originFromEnv(value: string | undefined) {
    if (!value) {
        return '';
    }

    try {
        return new URL(value).origin;
    } catch {
        return '';
    }
}

function shouldFailClosedForMissingAdminToken() {
    return (
        process.env.NODE_ENV === 'production' ||
        process.env.APP_BASE_URL?.startsWith('https://') ||
        process.env.NEXT_PUBLIC_APP_BASE_URL?.startsWith('https://')
    );
}

function isLocalDevOrigin(value: string) {
    if (process.env.NODE_ENV === 'production') {
        return false;
    }

    try {
        const host = new URL(value).hostname;

        return host === 'localhost' || host === '127.0.0.1' || host === '::1';
    } catch {
        return false;
    }
}

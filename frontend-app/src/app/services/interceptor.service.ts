
import { Injectable } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpErrorResponse,
  HttpClient
} from '@angular/common/http';

import { Router } from '@angular/router';

import {
  Observable,
  throwError
} from 'rxjs';

import {
  catchError,
  finalize,
  map,
  shareReplay,
  switchMap,
  tap
} from 'rxjs/operators';

interface RefreshTokenResponse {
  accessToken: string;
}

@Injectable({
  providedIn: 'root'
})
export class InterceptorService implements HttpInterceptor {

  private readonly apiBaseUrl = 'http://localhost:3000';

  private readonly refreshUrl =
    `${this.apiBaseUrl}/api/auth/refresh-token`;

  // Shared observable: concurrent failed requests use one refresh call.
  private refreshRequest$: Observable<string> | null = null;

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  intercept(
    req: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {

    // Do not attach your application's token to external APIs.
    const isBackendRequest = req.url.startsWith(this.apiBaseUrl);

    if (!isBackendRequest) {
      return next.handle(req);
    }

    // Enable cookies for backend requests.
    const backendRequest = req.clone({
      withCredentials: true
    });

    // Login, registration and refresh must not trigger another refresh.
    if (this.isPublicAuthRequest(req.url)) {
      return next.handle(backendRequest);
    }

    const accessToken = this.getAccessToken();

    const authRequest = this.addAccessToken(
      backendRequest,
      accessToken
    );

    return next.handle(authRequest).pipe(

      catchError((error: HttpErrorResponse) => {

        if (
          !this.isAccessTokenError(error) ||
          !accessToken
        ) {
          return throwError(() => error);
        }

        console.log('Access token expired. Refreshing...');

        return this.refreshAccessToken().pipe(

          switchMap((newAccessToken: string) => {

            console.log('New access token received.');

            const retryRequest = this.addAccessToken(
              backendRequest,
              newAccessToken
            );

            // Retry the original request with the new token.
            return next.handle(retryRequest);

          })

        );

      })

    );
  }

  // =====================================================
  // REFRESH ACCESS TOKEN
  // =====================================================

  private refreshAccessToken(): Observable<string> {

    // Reuse an ongoing refresh request if another API call
    // also receives 401 at the same time.
    if (!this.refreshRequest$) {

      this.refreshRequest$ = this.http
        .post<RefreshTokenResponse>(
          this.refreshUrl,
          {},
          { withCredentials: true }
        )
        .pipe(

          map(response => {

            if (!response?.accessToken) {
              throw new Error(
                'Refresh API did not return an access token.'
              );
            }

            return response.accessToken;

          }),

          tap(newAccessToken => {

            localStorage.setItem(
              'accessToken',
              newAccessToken
            );

          }),

          catchError(error => {

            console.error(
              'Refresh token failed:',
              error
            );

            this.clearSessionAndRedirect();

            return throwError(() => error);

          }),

          finalize(() => {

            this.refreshRequest$ = null;

          }),

          shareReplay({
            bufferSize: 1,
            refCount: false
          })

        );

    }

    return this.refreshRequest$;
  }

  // =====================================================
  // ADD BEARER TOKEN
  // =====================================================

  private addAccessToken(
    request: HttpRequest<any>,
    token: string | null
  ): HttpRequest<any> {

    if (!token) {
      return request;
    }

    return request.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  // =====================================================
  // GET STORED ACCESS TOKEN
  // =====================================================

  private getAccessToken(): string | null {

    return typeof localStorage !== 'undefined'
      ? localStorage.getItem('accessToken')
      : null;

  }

  // =====================================================
  // AUTH URL CHECK
  // =====================================================

  private isPublicAuthRequest(url: string): boolean {

    const publicUrls = [
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/send-otp',
      '/api/auth/verify-otp',
      '/api/auth/refresh-token'
    ];

    return publicUrls.some(path => url.includes(path));

  }

  // =====================================================
  // TOKEN EXPIRY CHECK
  // =====================================================

  private isAccessTokenError(
    error: HttpErrorResponse
  ): boolean {

    return (
      error.status === 401 ||
      (
        error.status === 403 &&
        error.error?.code === 'ACCESS_TOKEN_EXPIRED'
      )
    );

  }

  // =====================================================
  // CLEAR SESSION
  // =====================================================

  private clearSessionAndRedirect(): void {

    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');

    this.router.navigate(['/login'], {
      queryParams: {
        returnUrl: this.router.url
      }
    });

  }

}

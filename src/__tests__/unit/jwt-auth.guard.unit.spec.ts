import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { IS_PUBLIC_KEY } from '../../auth/decorators/public.decorator';
import { UserRole } from '../../common/enums/user-role.enum';

const makeContext = (options: {
  isPublic?: boolean;
  authHeader?: string;
  user?: any;
}) => {
  const request: any = { headers: {}, user: options.user };
  if (options.authHeader !== undefined) {
    request.headers['authorization'] = options.authHeader;
  }

  return {
    getHandler: vi.fn(),
    getClass: vi.fn(),
    switchToHttp: vi.fn().mockReturnValue({
      getRequest: vi.fn().mockReturnValue(request),
    }),
    _request: request,
  } as any;
};

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtService: {
    verify: ReturnType<typeof vi.fn>;
    sign: ReturnType<typeof vi.fn>;
  };
  let reflector: { getAllAndOverride: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    jwtService = { verify: vi.fn(), sign: vi.fn() };
    reflector = { getAllAndOverride: vi.fn() };
    guard = new JwtAuthGuard(
      jwtService as unknown as JwtService,
      reflector as unknown as Reflector,
    );
  });

  describe('@Public() routes', () => {
    it('returns true without checking token for public routes', () => {
      reflector.getAllAndOverride.mockReturnValue(true);
      const ctx = makeContext({ isPublic: true });

      const result = guard.canActivate(ctx);

      expect(result).toBe(true);
      expect(jwtService.verify).not.toHaveBeenCalled();
    });
  });

  describe('protected routes', () => {
    it('returns true and attaches user for valid Bearer token', () => {
      reflector.getAllAndOverride.mockReturnValue(false);
      const payload = {
        userId: 'user-id',
        login: 'user',
        role: UserRole.VIEWER,
      };
      jwtService.verify.mockReturnValue(payload);
      const ctx = makeContext({ authHeader: 'Bearer valid.jwt.token' });

      const result = guard.canActivate(ctx);

      expect(result).toBe(true);
      expect(ctx._request.user).toEqual(payload);
    });

    it('throws UnauthorizedException when Authorization header is missing', () => {
      reflector.getAllAndOverride.mockReturnValue(false);
      const ctx = makeContext({});

      expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException when Authorization header does not start with Bearer', () => {
      reflector.getAllAndOverride.mockReturnValue(false);
      const ctx = makeContext({ authHeader: 'Basic abc123' });

      expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException with "expired" message for TokenExpiredError', () => {
      reflector.getAllAndOverride.mockReturnValue(false);
      const expiredError = new Error('jwt expired');
      expiredError.name = 'TokenExpiredError';
      jwtService.verify.mockImplementation(() => {
        throw expiredError;
      });
      const ctx = makeContext({ authHeader: 'Bearer expired.token' });

      expect(() => guard.canActivate(ctx)).toThrow(
        new UnauthorizedException('Access token has expired'),
      );
    });

    it('throws UnauthorizedException with "invalid" message for other JWT errors', () => {
      reflector.getAllAndOverride.mockReturnValue(false);
      jwtService.verify.mockImplementation(() => {
        throw new Error('invalid signature');
      });
      const ctx = makeContext({ authHeader: 'Bearer invalid.token' });

      expect(() => guard.canActivate(ctx)).toThrow(
        new UnauthorizedException('Access token is invalid'),
      );
    });

    it('throws UnauthorizedException for malformed token', () => {
      reflector.getAllAndOverride.mockReturnValue(false);
      jwtService.verify.mockImplementation(() => {
        throw new Error('malformed');
      });
      const ctx = makeContext({ authHeader: 'Bearer not-a-jwt' });

      expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
    });

    it('reads IS_PUBLIC_KEY from both handler and class', () => {
      reflector.getAllAndOverride.mockReturnValue(false);
      jwtService.verify.mockReturnValue({
        userId: 'id',
        login: 'u',
        role: UserRole.ADMIN,
      });
      const ctx = makeContext({ authHeader: 'Bearer valid.token' });

      guard.canActivate(ctx);

      expect(reflector.getAllAndOverride).toHaveBeenCalledWith(IS_PUBLIC_KEY, [
        ctx.getHandler(),
        ctx.getClass(),
      ]);
    });
  });
});

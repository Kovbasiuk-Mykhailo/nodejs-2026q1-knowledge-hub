import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { ROLES_KEY } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';

const makeContext = (user: { role: UserRole } | null, roles?: UserRole[]) => {
  const request: any = { user };
  return {
    getHandler: vi.fn(),
    getClass: vi.fn(),
    switchToHttp: vi.fn().mockReturnValue({
      getRequest: vi.fn().mockReturnValue(request),
    }),
    _roles: roles,
  } as any;
};

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: { getAllAndOverride: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    reflector = { getAllAndOverride: vi.fn() };
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  describe('no @Roles() decorator', () => {
    it('returns true when no roles are required', () => {
      reflector.getAllAndOverride.mockReturnValue(undefined);
      const ctx = makeContext({ role: UserRole.VIEWER });

      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('returns true when roles array is empty', () => {
      reflector.getAllAndOverride.mockReturnValue([]);
      const ctx = makeContext({ role: UserRole.VIEWER });

      expect(guard.canActivate(ctx)).toBe(true);
    });
  });

  describe('with @Roles() decorator', () => {
    it('returns true when user has required role', () => {
      reflector.getAllAndOverride.mockReturnValue([UserRole.ADMIN]);
      const ctx = makeContext({ role: UserRole.ADMIN });

      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('returns true when user has one of multiple required roles', () => {
      reflector.getAllAndOverride.mockReturnValue([
        UserRole.EDITOR,
        UserRole.ADMIN,
      ]);
      const ctx = makeContext({ role: UserRole.EDITOR });

      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('throws ForbiddenException when user lacks required role', () => {
      reflector.getAllAndOverride.mockReturnValue([UserRole.ADMIN]);
      const ctx = makeContext({ role: UserRole.VIEWER });

      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    });

    it('throws ForbiddenException when EDITOR accesses ADMIN-only route', () => {
      reflector.getAllAndOverride.mockReturnValue([UserRole.ADMIN]);
      const ctx = makeContext({ role: UserRole.EDITOR });

      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    });

    it('throws ForbiddenException when VIEWER accesses EDITOR-only route', () => {
      reflector.getAllAndOverride.mockReturnValue([UserRole.EDITOR]);
      const ctx = makeContext({ role: UserRole.VIEWER });

      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    });

    it('reads ROLES_KEY from both handler and class', () => {
      reflector.getAllAndOverride.mockReturnValue([UserRole.ADMIN]);
      const ctx = makeContext({ role: UserRole.ADMIN });

      guard.canActivate(ctx);

      expect(reflector.getAllAndOverride).toHaveBeenCalledWith(ROLES_KEY, [
        ctx.getHandler(),
        ctx.getClass(),
      ]);
    });
  });
});

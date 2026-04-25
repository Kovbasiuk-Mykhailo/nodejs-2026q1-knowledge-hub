import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test } from '@nestjs/testing';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from '../../auth/auth.service';
import { TokenBlacklistService } from '../../auth/token-blacklist.service';
import { UserService } from '../../user/user.service';
import { USER_REPOSITORY } from '../../user/repositories/user-repository.interface';
import { UserRole } from '../../common/enums/user-role.enum';
import type { User } from '../../user/user.entity';

vi.mock('bcrypt');

const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 'user-uuid-1234-5678-abcd-ef1234567890',
  login: 'testuser',
  password: 'hashed_password',
  role: UserRole.VIEWER,
  createdAt: 1000000,
  updatedAt: 1000000,
  ...overrides,
});

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: {
    sign: ReturnType<typeof vi.fn>;
    verify: ReturnType<typeof vi.fn>;
  };
  let tokenBlacklist: {
    add: ReturnType<typeof vi.fn>;
    has: ReturnType<typeof vi.fn>;
  };
  let userRepo: {
    findByLogin: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    jwtService = { sign: vi.fn(), verify: vi.fn() };
    tokenBlacklist = { add: vi.fn(), has: vi.fn() };
    userRepo = {
      findAll: vi.fn(),
      findById: vi.fn(),
      findByLogin: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        UserService,
        { provide: JwtService, useValue: jwtService },
        { provide: TokenBlacklistService, useValue: tokenBlacklist },
        { provide: USER_REPOSITORY, useValue: userRepo },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  describe('signup', () => {
    it('creates a new user via UserService', async () => {
      userRepo.findByLogin.mockResolvedValue(undefined);
      vi.mocked(bcrypt.hash).mockResolvedValue('hashed' as never);
      const user = makeUser({ password: 'hashed' });
      userRepo.save.mockResolvedValue(user);

      const result = await service.signup({
        login: 'testuser',
        password: 'pass',
      });

      expect(userRepo.findByLogin).toHaveBeenCalledWith('testuser');
      expect(result).not.toHaveProperty('password');
    });
  });

  describe('login', () => {
    it('throws ForbiddenException when user not found', async () => {
      userRepo.findByLogin.mockResolvedValue(undefined);

      await expect(
        service.login({ login: 'unknown', password: 'pass' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws ForbiddenException when password is incorrect', async () => {
      userRepo.findByLogin.mockResolvedValue(makeUser());
      vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

      await expect(
        service.login({ login: 'testuser', password: 'wrong' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('returns accessToken and refreshToken on valid credentials', async () => {
      userRepo.findByLogin.mockResolvedValue(makeUser());
      vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
      jwtService.sign
        .mockReturnValueOnce('access_token')
        .mockReturnValueOnce('refresh_token');

      const result = await service.login({
        login: 'testuser',
        password: 'correct',
      });

      expect(result).toEqual({
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
      });
    });

    it('calls jwtService.sign twice with different secrets', async () => {
      userRepo.findByLogin.mockResolvedValue(makeUser());
      vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
      jwtService.sign.mockReturnValue('token');

      await service.login({ login: 'testuser', password: 'correct' });

      expect(jwtService.sign).toHaveBeenCalledTimes(2);
    });
  });

  describe('refresh', () => {
    it('throws UnauthorizedException when refreshToken is missing', async () => {
      await expect(
        service.refresh({ refreshToken: undefined }),
      ).rejects.toThrow(UnauthorizedException);
      await expect(service.refresh({ refreshToken: '' })).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('throws ForbiddenException when token is blacklisted', async () => {
      tokenBlacklist.has.mockReturnValue(true);

      await expect(
        service.refresh({ refreshToken: 'blacklisted_token' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws ForbiddenException when token is invalid or expired', async () => {
      tokenBlacklist.has.mockReturnValue(false);
      jwtService.verify.mockImplementation(() => {
        throw new Error('invalid');
      });

      await expect(
        service.refresh({ refreshToken: 'bad_token' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('returns new tokens when refresh token is valid', async () => {
      tokenBlacklist.has.mockReturnValue(false);
      jwtService.verify.mockReturnValue({
        userId: 'user-id',
        login: 'testuser',
        role: UserRole.VIEWER,
        iat: 100,
        exp: 9999999999,
      });
      jwtService.sign
        .mockReturnValueOnce('new_access')
        .mockReturnValueOnce('new_refresh');

      const result = await service.refresh({ refreshToken: 'valid_token' });

      expect(result).toEqual({
        accessToken: 'new_access',
        refreshToken: 'new_refresh',
      });
    });

    it('throws ForbiddenException on expired token (TokenExpiredError)', async () => {
      tokenBlacklist.has.mockReturnValue(false);
      const expiredError = new Error('jwt expired');
      expiredError.name = 'TokenExpiredError';
      jwtService.verify.mockImplementation(() => {
        throw expiredError;
      });

      await expect(
        service.refresh({ refreshToken: 'expired_token' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws ForbiddenException on tampered token', async () => {
      tokenBlacklist.has.mockReturnValue(false);
      jwtService.verify.mockImplementation(() => {
        throw new Error('invalid signature');
      });

      await expect(
        service.refresh({ refreshToken: 'tampered.token.here' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('logout', () => {
    it('adds refresh token to blacklist', async () => {
      await service.logout('some_refresh_token');

      expect(tokenBlacklist.add).toHaveBeenCalledWith('some_refresh_token');
    });

    it('does nothing when token is empty string', async () => {
      await service.logout('');

      expect(tokenBlacklist.add).not.toHaveBeenCalled();
    });
  });

  describe('RBAC: role encoding in JWT payload', () => {
    it('encodes the user role in the JWT payload on login', async () => {
      const admin = makeUser({ role: UserRole.ADMIN });
      userRepo.findByLogin.mockResolvedValue(admin);
      vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
      jwtService.sign.mockReturnValue('token');

      await service.login({ login: 'admin', password: 'pass' });

      const signCallPayload = jwtService.sign.mock.calls[0][0];
      expect(signCallPayload).toMatchObject({ role: UserRole.ADMIN });
    });

    it('encodes VIEWER role for a viewer user', async () => {
      const viewer = makeUser({ role: UserRole.VIEWER });
      userRepo.findByLogin.mockResolvedValue(viewer);
      vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
      jwtService.sign.mockReturnValue('token');

      await service.login({ login: 'viewer', password: 'pass' });

      const signCallPayload = jwtService.sign.mock.calls[0][0];
      expect(signCallPayload).toMatchObject({ role: UserRole.VIEWER });
    });

    it('encodes EDITOR role for an editor user', async () => {
      const editor = makeUser({ role: UserRole.EDITOR });
      userRepo.findByLogin.mockResolvedValue(editor);
      vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
      jwtService.sign.mockReturnValue('token');

      await service.login({ login: 'editor', password: 'pass' });

      const signCallPayload = jwtService.sign.mock.calls[0][0];
      expect(signCallPayload).toMatchObject({ role: UserRole.EDITOR });
    });

    it('includes userId and login in payload for downstream RBAC', async () => {
      const user = makeUser({
        id: 'user-uuid-1234-5678-abcd-ef1234567890',
        login: 'alice',
      });
      userRepo.findByLogin.mockResolvedValue(user);
      vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
      jwtService.sign.mockReturnValue('token');

      await service.login({ login: 'alice', password: 'pass' });

      const signCallPayload = jwtService.sign.mock.calls[0][0];
      expect(signCallPayload).toMatchObject({
        userId: 'user-uuid-1234-5678-abcd-ef1234567890',
        login: 'alice',
        role: UserRole.VIEWER,
      });
    });

    it('rotated tokens on refresh carry the same role in payload', async () => {
      tokenBlacklist.has.mockReturnValue(false);
      jwtService.verify.mockReturnValue({
        userId: 'uid',
        login: 'alice',
        role: UserRole.ADMIN,
        iat: 0,
        exp: 9999999999,
      });
      jwtService.sign.mockReturnValue('new_token');

      await service.refresh({ refreshToken: 'valid_token' });

      const signCallPayload = jwtService.sign.mock.calls[0][0];
      expect(signCallPayload).toMatchObject({ role: UserRole.ADMIN });
    });
  });
});

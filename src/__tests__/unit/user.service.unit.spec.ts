import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserService } from '../../user/user.service';
import { USER_REPOSITORY } from '../../user/repositories/user-repository.interface';
import { UserRole } from '../../common/enums/user-role.enum';
import type { User } from '../../user/user.entity';
import type { IUserRepository } from '../../user/repositories/user-repository.interface';

vi.mock('bcrypt');

const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  login: 'testuser',
  password: 'hashed_password',
  role: UserRole.VIEWER,
  createdAt: 1000000,
  updatedAt: 1000000,
  ...overrides,
});

describe('UserService', () => {
  let service: UserService;
  let repo: Record<keyof IUserRepository, ReturnType<typeof vi.fn>>;

  beforeEach(async () => {
    repo = {
      findAll: vi.fn(),
      findById: vi.fn(),
      findByLogin: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [UserService, { provide: USER_REPOSITORY, useValue: repo }],
    }).compile();

    service = module.get(UserService);
  });

  describe('findAll', () => {
    it('returns array of users without password', async () => {
      const user = makeUser();
      repo.findAll.mockResolvedValue([user]);

      const result = await service.findAll();

      expect(Array.isArray(result)).toBe(true);
      const first = (result as any[])[0];
      expect(first.id).toBe(user.id);
      expect(first).not.toHaveProperty('password');
    });

    it('returns paginated result with password stripped', async () => {
      const user = makeUser();
      repo.findAll.mockResolvedValue({
        data: [user],
        total: 1,
        page: 1,
        limit: 10,
      });

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('total', 1);
      const safeUser = (result as any).data[0];
      expect(safeUser).not.toHaveProperty('password');
    });
  });

  describe('findByLogin', () => {
    it('delegates to repository', async () => {
      const user = makeUser();
      repo.findByLogin.mockResolvedValue(user);

      const result = await service.findByLogin('testuser');

      expect(repo.findByLogin).toHaveBeenCalledWith('testuser');
      expect(result).toEqual(user);
    });

    it('returns undefined when user not found', async () => {
      repo.findByLogin.mockResolvedValue(undefined);

      const result = await service.findByLogin('unknown');

      expect(result).toBeUndefined();
    });
  });

  describe('findOne', () => {
    it('returns user without password', async () => {
      const user = makeUser();
      repo.findById.mockResolvedValue(user);

      const result = await service.findOne(user.id);

      expect(result.id).toBe(user.id);
      expect(result).not.toHaveProperty('password');
    });

    it('throws NotFoundException when user does not exist', async () => {
      repo.findById.mockResolvedValue(undefined);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('hashes password and saves user', async () => {
      repo.findByLogin.mockResolvedValue(undefined);
      vi.mocked(bcrypt.hash).mockResolvedValue('hashed' as never);
      const user = makeUser({ password: 'hashed' });
      repo.save.mockResolvedValue(user);

      const result = await service.create({
        login: 'testuser',
        password: 'plaintext',
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('plaintext', expect.any(Number));
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ password: 'hashed' }),
      );
      expect(result).not.toHaveProperty('password');
    });

    it('assigns VIEWER role by default', async () => {
      repo.findByLogin.mockResolvedValue(undefined);
      vi.mocked(bcrypt.hash).mockResolvedValue('hashed' as never);
      const user = makeUser({ role: UserRole.VIEWER });
      repo.save.mockResolvedValue(user);

      await service.create({ login: 'testuser', password: 'pass' });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ role: UserRole.VIEWER }),
      );
    });

    it('uses provided role when specified', async () => {
      repo.findByLogin.mockResolvedValue(undefined);
      vi.mocked(bcrypt.hash).mockResolvedValue('hashed' as never);
      const user = makeUser({ role: UserRole.ADMIN });
      repo.save.mockResolvedValue(user);

      await service.create({
        login: 'admin',
        password: 'pass',
        role: UserRole.ADMIN,
      });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ role: UserRole.ADMIN }),
      );
    });

    it('throws BadRequestException on duplicate login', async () => {
      repo.findByLogin.mockResolvedValue(makeUser());

      await expect(
        service.create({ login: 'testuser', password: 'pass' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('returns created user without password', async () => {
      repo.findByLogin.mockResolvedValue(undefined);
      vi.mocked(bcrypt.hash).mockResolvedValue('hashed' as never);
      const user = makeUser();
      repo.save.mockResolvedValue(user);

      const result = await service.create({
        login: 'testuser',
        password: 'pass',
      });

      expect(result).not.toHaveProperty('password');
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('login');
    });
  });

  describe('updatePassword', () => {
    it('throws NotFoundException when user does not exist', async () => {
      repo.findById.mockResolvedValue(undefined);

      await expect(
        service.updatePassword('missing-id', {
          oldPassword: 'old',
          newPassword: 'new',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when old password is wrong', async () => {
      repo.findById.mockResolvedValue(makeUser());
      vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

      await expect(
        service.updatePassword('some-id', {
          oldPassword: 'wrong',
          newPassword: 'new',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('updates password and returns user without password field', async () => {
      const user = makeUser();
      repo.findById.mockResolvedValue(user);
      vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
      vi.mocked(bcrypt.hash).mockResolvedValue('new_hashed' as never);
      repo.save.mockResolvedValue({ ...user, password: 'new_hashed' });

      const result = await service.updatePassword(user.id, {
        oldPassword: 'correct',
        newPassword: 'new',
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('new', expect.any(Number));
      expect(result).not.toHaveProperty('password');
    });
  });

  describe('remove', () => {
    it('deletes user when found', async () => {
      const user = makeUser();
      repo.findById.mockResolvedValue(user);
      repo.delete.mockResolvedValue(undefined);

      await service.remove(user.id);

      expect(repo.delete).toHaveBeenCalledWith(user.id);
    });

    it('throws NotFoundException when user does not exist', async () => {
      repo.findById.mockResolvedValue(undefined);

      await expect(service.remove('non-existent')).rejects.toThrow(
        NotFoundException,
      );
      expect(repo.delete).not.toHaveBeenCalled();
    });
  });

  describe('password stripping', () => {
    it('password field is never present in any returned object from findAll', async () => {
      repo.findAll.mockResolvedValue([
        makeUser(),
        makeUser({ id: 'other-id', login: 'other' }),
      ]);

      const result = (await service.findAll()) as any[];

      result.forEach((u) => expect(u).not.toHaveProperty('password'));
    });
  });
});

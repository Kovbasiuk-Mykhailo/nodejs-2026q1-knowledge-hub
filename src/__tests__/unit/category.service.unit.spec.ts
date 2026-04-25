import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { CategoryService } from '../../category/category.service';
import { CATEGORY_REPOSITORY } from '../../category/repositories/category-repository.interface';
import type { Category } from '../../category/category.entity';
import type { ICategoryRepository } from '../../category/repositories/category-repository.interface';

const makeCategory = (overrides: Partial<Category> = {}): Category => ({
  id: 'cat-uuid-1234-5678-abcd-ef1234567890',
  name: 'Technology',
  description: 'Tech articles',
  ...overrides,
});

describe('CategoryService', () => {
  let service: CategoryService;
  let repo: Record<keyof ICategoryRepository, ReturnType<typeof vi.fn>>;

  beforeEach(async () => {
    repo = {
      findAll: vi.fn(),
      findById: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        CategoryService,
        { provide: CATEGORY_REPOSITORY, useValue: repo },
      ],
    }).compile();

    service = module.get(CategoryService);
  });

  describe('findAll', () => {
    it('returns list of categories', async () => {
      const categories = [makeCategory()];
      repo.findAll.mockResolvedValue(categories);

      const result = await service.findAll();

      expect(result).toEqual(categories);
    });

    it('returns paginated result', async () => {
      const paginated = {
        data: [makeCategory()],
        total: 1,
        page: 1,
        limit: 10,
      };
      repo.findAll.mockResolvedValue(paginated);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result).toEqual(paginated);
    });
  });

  describe('findOne', () => {
    it('returns category when found', async () => {
      const category = makeCategory();
      repo.findById.mockResolvedValue(category);

      const result = await service.findOne(category.id);

      expect(result).toEqual(category);
    });

    it('throws NotFoundException when category not found', async () => {
      repo.findById.mockResolvedValue(undefined);

      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('saves and returns new category', async () => {
      const category = makeCategory();
      repo.save.mockResolvedValue(category);

      const result = await service.create({
        name: 'Technology',
        description: 'Tech articles',
      });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Technology',
          description: 'Tech articles',
        }),
      );
      expect(result).toEqual(category);
    });
  });

  describe('update', () => {
    it('updates only provided fields', async () => {
      const category = makeCategory();
      repo.findById.mockResolvedValue(category);
      repo.save.mockImplementation(async (c) => c);

      const result = await service.update(category.id, { name: 'Science' });

      expect(result.name).toBe('Science');
      expect(result.description).toBe(category.description);
    });

    it('throws NotFoundException when category not found', async () => {
      repo.findById.mockResolvedValue(undefined);

      await expect(
        service.update('non-existent', { name: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes category when found', async () => {
      const category = makeCategory();
      repo.findById.mockResolvedValue(category);
      repo.delete.mockResolvedValue(undefined);

      await service.remove(category.id);

      expect(repo.delete).toHaveBeenCalledWith(category.id);
    });

    it('throws NotFoundException when category not found', async () => {
      repo.findById.mockResolvedValue(undefined);

      await expect(service.remove('non-existent')).rejects.toThrow(
        NotFoundException,
      );
      expect(repo.delete).not.toHaveBeenCalled();
    });
  });
});

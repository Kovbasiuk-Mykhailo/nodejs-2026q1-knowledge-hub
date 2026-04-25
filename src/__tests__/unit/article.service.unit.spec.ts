import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test } from '@nestjs/testing';
import {
  ForbiddenException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ArticleService } from '../../article/article.service';
import { ARTICLE_REPOSITORY } from '../../article/repositories/article-repository.interface';
import { ArticleStatus } from '../../common/enums/article-status.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import type { Article } from '../../article/article.entity';
import type { IArticleRepository } from '../../article/repositories/article-repository.interface';

const makeArticle = (overrides: Partial<Article> = {}): Article => ({
  id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  title: 'Test Article',
  content: 'Some content',
  status: ArticleStatus.DRAFT,
  authorId: 'author-uuid-1234-5678-abcd-ef1234567890',
  categoryId: null,
  tags: [],
  createdAt: 1000000,
  updatedAt: 1000000,
  ...overrides,
});

describe('ArticleService', () => {
  let service: ArticleService;
  let repo: Record<keyof IArticleRepository, ReturnType<typeof vi.fn>>;

  beforeEach(async () => {
    repo = {
      findAll: vi.fn(),
      findById: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        ArticleService,
        { provide: ARTICLE_REPOSITORY, useValue: repo },
      ],
    }).compile();

    service = module.get(ArticleService);
  });

  describe('findAll', () => {
    it('passes filter and query to repository', async () => {
      repo.findAll.mockResolvedValue([]);

      await service.findAll(
        { status: ArticleStatus.PUBLISHED, categoryId: 'cat-id', tag: 'ts' },
        { page: 1, limit: 5 },
      );

      expect(repo.findAll).toHaveBeenCalledWith(
        { status: ArticleStatus.PUBLISHED, categoryId: 'cat-id', tag: 'ts' },
        { page: 1, limit: 5 },
      );
    });

    it('returns articles from repository', async () => {
      const articles = [makeArticle(), makeArticle({ id: 'other-id' })];
      repo.findAll.mockResolvedValue(articles);

      const result = await service.findAll();

      expect(result).toEqual(articles);
    });

    it('returns paginated result when repo returns one', async () => {
      const paginated = { data: [makeArticle()], total: 1, page: 1, limit: 10 };
      repo.findAll.mockResolvedValue(paginated);

      const result = await service.findAll({}, { page: 1, limit: 10 });

      expect(result).toEqual(paginated);
    });
  });

  describe('findOne', () => {
    it('returns article when found', async () => {
      const article = makeArticle();
      repo.findById.mockResolvedValue(article);

      const result = await service.findOne(article.id);

      expect(result).toEqual(article);
    });

    it('throws NotFoundException when article does not exist', async () => {
      repo.findById.mockResolvedValue(undefined);

      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('creates article with DRAFT as default status', async () => {
      const article = makeArticle({ status: ArticleStatus.DRAFT });
      repo.save.mockResolvedValue(article);

      await service.create({ title: 'Title', content: 'Content' });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: ArticleStatus.DRAFT }),
      );
    });

    it('creates article with provided status', async () => {
      const article = makeArticle({ status: ArticleStatus.PUBLISHED });
      repo.save.mockResolvedValue(article);

      await service.create({
        title: 'Title',
        content: 'Content',
        status: ArticleStatus.PUBLISHED,
      });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: ArticleStatus.PUBLISHED }),
      );
    });

    it('defaults tags to empty array when not provided', async () => {
      const article = makeArticle({ tags: [] });
      repo.save.mockResolvedValue(article);

      await service.create({ title: 'Title', content: 'Content' });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ tags: [] }),
      );
    });

    it('defaults authorId and categoryId to null when not provided', async () => {
      const article = makeArticle({ authorId: null, categoryId: null });
      repo.save.mockResolvedValue(article);

      await service.create({ title: 'Title', content: 'Content' });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ authorId: null, categoryId: null }),
      );
    });

    it('saves provided tags, authorId, categoryId', async () => {
      const article = makeArticle({
        tags: ['ts', 'nestjs'],
        authorId: 'author-uuid-1234-5678-abcd-ef1234567890',
        categoryId: 'cat-uuid-1234-5678-abcd-ef1234567890',
      });
      repo.save.mockResolvedValue(article);

      await service.create({
        title: 'Title',
        content: 'Content',
        tags: ['ts', 'nestjs'],
        authorId: 'author-uuid-1234-5678-abcd-ef1234567890',
        categoryId: 'cat-uuid-1234-5678-abcd-ef1234567890',
      });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ tags: ['ts', 'nestjs'] }),
      );
    });
  });

  describe('update', () => {
    it('updates only provided fields', async () => {
      const article = makeArticle();
      repo.findById.mockResolvedValue(article);
      repo.save.mockResolvedValue({ ...article, title: 'Updated' });

      await service.update(article.id, { title: 'Updated' });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Updated', content: article.content }),
      );
    });

    it('allows ADMIN to update any article regardless of author', async () => {
      const article = makeArticle({
        authorId: 'someone-elses-uuid-1234-5678-abcd',
      });
      repo.findById.mockResolvedValue(article);
      repo.save.mockResolvedValue(article);

      await expect(
        service.update(
          article.id,
          { title: 'New' },
          {
            userId: 'admin-uuid-1234-5678-abcd-ef12',
            login: 'admin',
            role: UserRole.ADMIN,
          },
        ),
      ).resolves.not.toThrow();
    });

    it('throws ForbiddenException when EDITOR updates article they do not own', async () => {
      const article = makeArticle({
        authorId: 'owner-uuid-1234-5678-abcd-ef1234',
      });
      repo.findById.mockResolvedValue(article);

      await expect(
        service.update(
          article.id,
          { title: 'New' },
          {
            userId: 'other-uuid-1234-5678-abcd-ef1234',
            login: 'editor',
            role: UserRole.EDITOR,
          },
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('allows EDITOR to update their own article', async () => {
      const authorId = 'editor-uuid-1234-5678-abcd-ef12';
      const article = makeArticle({ authorId });
      repo.findById.mockResolvedValue(article);
      repo.save.mockResolvedValue(article);

      await expect(
        service.update(
          article.id,
          { title: 'New' },
          {
            userId: authorId,
            login: 'editor',
            role: UserRole.EDITOR,
          },
        ),
      ).resolves.not.toThrow();
    });

    it('handles status transition DRAFT → PUBLISHED → ARCHIVED', async () => {
      const article = makeArticle({ status: ArticleStatus.DRAFT });
      repo.findById.mockResolvedValue(article);
      repo.save.mockImplementation(async (a) => a);

      await service.update(article.id, { status: ArticleStatus.PUBLISHED });
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: ArticleStatus.PUBLISHED }),
      );

      article.status = ArticleStatus.PUBLISHED;
      await service.update(article.id, { status: ArticleStatus.ARCHIVED });
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: ArticleStatus.ARCHIVED }),
      );
    });

    it('throws NotFoundException when article does not exist', async () => {
      repo.findById.mockResolvedValue(undefined);

      await expect(
        service.update('non-existent', { title: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('updates tags when provided', async () => {
      const article = makeArticle({ tags: ['old-tag'] });
      repo.findById.mockResolvedValue(article);
      repo.save.mockImplementation(async (a) => a);

      const result = await service.update(article.id, {
        tags: ['new-tag', 'another'],
      });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ tags: ['new-tag', 'another'] }),
      );
      expect(result.tags).toEqual(['new-tag', 'another']);
    });

    it('does not modify tags when not provided in update', async () => {
      const article = makeArticle({ tags: ['keep-me'] });
      repo.findById.mockResolvedValue(article);
      repo.save.mockImplementation(async (a) => a);

      await service.update(article.id, { title: 'New title' });

      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ tags: ['keep-me'] }),
      );
    });

    it('service places no restriction on status transitions (ARCHIVED → DRAFT allowed)', async () => {
      const article = makeArticle({ status: ArticleStatus.ARCHIVED });
      repo.findById.mockResolvedValue(article);
      repo.save.mockImplementation(async (a) => a);

      const result = await service.update(article.id, {
        status: ArticleStatus.DRAFT,
      });

      expect(result.status).toBe(ArticleStatus.DRAFT);
    });
  });

  describe('remove', () => {
    it('deletes article when found', async () => {
      const article = makeArticle();
      repo.findById.mockResolvedValue(article);
      repo.delete.mockResolvedValue(undefined);

      await service.remove(article.id);

      expect(repo.delete).toHaveBeenCalledWith(article.id);
    });

    it('throws NotFoundException when article does not exist', async () => {
      repo.findById.mockResolvedValue(undefined);

      await expect(service.remove('non-existent')).rejects.toThrow(
        NotFoundException,
      );
      expect(repo.delete).not.toHaveBeenCalled();
    });
  });

  describe('validateExists', () => {
    it('does not throw when article exists', async () => {
      repo.findById.mockResolvedValue(makeArticle());

      await expect(service.validateExists('some-id')).resolves.not.toThrow();
    });

    it('throws UnprocessableEntityException when article does not exist', async () => {
      repo.findById.mockResolvedValue(undefined);

      await expect(service.validateExists('non-existent')).rejects.toThrow(
        UnprocessableEntityException,
      );
    });
  });
});

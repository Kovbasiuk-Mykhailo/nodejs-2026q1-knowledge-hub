import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test } from '@nestjs/testing';
import {
  ForbiddenException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { CommentService } from '../../comment/comment.service';
import { ArticleService } from '../../article/article.service';
import { COMMENT_REPOSITORY } from '../../comment/repositories/comment-repository.interface';
import { ARTICLE_REPOSITORY } from '../../article/repositories/article-repository.interface';
import { UserRole } from '../../common/enums/user-role.enum';
import type { Comment } from '../../comment/comment.entity';
import type { ICommentRepository } from '../../comment/repositories/comment-repository.interface';
import type { IArticleRepository } from '../../article/repositories/article-repository.interface';

const makeComment = (overrides: Partial<Comment> = {}): Comment => ({
  id: 'comment-uuid-1234-5678-abcd-ef12',
  content: 'Test comment',
  articleId: 'article-uuid-1234-5678-abcd-ef12',
  authorId: 'author-uuid-1234-5678-abcd-ef12',
  createdAt: 1000000,
  ...overrides,
});

describe('CommentService', () => {
  let service: CommentService;
  let commentRepo: Record<keyof ICommentRepository, ReturnType<typeof vi.fn>>;
  let articleRepo: Record<keyof IArticleRepository, ReturnType<typeof vi.fn>>;

  beforeEach(async () => {
    commentRepo = {
      findAll: vi.fn(),
      findById: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
      deleteByArticleId: vi.fn(),
      deleteByAuthorId: vi.fn(),
    };

    articleRepo = {
      findAll: vi.fn(),
      findById: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        CommentService,
        ArticleService,
        { provide: COMMENT_REPOSITORY, useValue: commentRepo },
        { provide: ARTICLE_REPOSITORY, useValue: articleRepo },
      ],
    }).compile();

    service = module.get(CommentService);
  });

  describe('findByArticle', () => {
    it('returns comments for an article', async () => {
      const comments = [makeComment()];
      commentRepo.findAll.mockResolvedValue(comments);

      const result = await service.findByArticle(
        'article-uuid-1234-5678-abcd-ef12',
      );

      expect(commentRepo.findAll).toHaveBeenCalledWith({
        articleId: 'article-uuid-1234-5678-abcd-ef12',
      });
      expect(result).toEqual(comments);
    });
  });

  describe('findOne', () => {
    it('returns comment when found', async () => {
      const comment = makeComment();
      commentRepo.findById.mockResolvedValue(comment);

      const result = await service.findOne(comment.id);

      expect(result).toEqual(comment);
    });

    it('throws NotFoundException when comment not found', async () => {
      commentRepo.findById.mockResolvedValue(undefined);

      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('validates article exists before creating comment', async () => {
      const articleId = 'article-uuid-1234-5678-abcd-ef12';
      articleRepo.findById.mockResolvedValue({ id: articleId } as any);
      commentRepo.save.mockResolvedValue(makeComment());

      await service.create({ content: 'Hello', articleId });

      expect(articleRepo.findById).toHaveBeenCalledWith(articleId);
    });

    it('throws UnprocessableEntityException when article does not exist', async () => {
      articleRepo.findById.mockResolvedValue(undefined);

      await expect(
        service.create({
          content: 'Hello',
          articleId: 'missing-article-uuid-1234-5678',
        }),
      ).rejects.toThrow(UnprocessableEntityException);
    });

    it('creates comment with null authorId when not provided', async () => {
      const articleId = 'article-uuid-1234-5678-abcd-ef12';
      articleRepo.findById.mockResolvedValue({ id: articleId } as any);
      commentRepo.save.mockResolvedValue(makeComment({ authorId: null }));

      await service.create({ content: 'Hello', articleId });

      expect(commentRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ authorId: null }),
      );
    });

    it('creates comment with provided authorId', async () => {
      const articleId = 'article-uuid-1234-5678-abcd-ef12';
      const authorId = 'author-uuid-1234-5678-abcd-ef12';
      articleRepo.findById.mockResolvedValue({ id: articleId } as any);
      commentRepo.save.mockResolvedValue(makeComment({ authorId }));

      await service.create({ content: 'Hello', articleId, authorId });

      expect(commentRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ authorId }),
      );
    });
  });

  describe('remove', () => {
    it('throws NotFoundException when comment not found', async () => {
      commentRepo.findById.mockResolvedValue(undefined);

      await expect(service.remove('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('allows ADMIN to delete any comment', async () => {
      const comment = makeComment({
        authorId: 'someone-else-uuid-1234-5678-abcd',
      });
      commentRepo.findById.mockResolvedValue(comment);
      commentRepo.delete.mockResolvedValue(undefined);

      await expect(
        service.remove(comment.id, {
          userId: 'admin-uuid-1234-5678-abcd-ef1234',
          login: 'admin',
          role: UserRole.ADMIN,
        }),
      ).resolves.not.toThrow();

      expect(commentRepo.delete).toHaveBeenCalledWith(comment.id);
    });

    it('throws ForbiddenException when EDITOR deletes another user comment', async () => {
      const comment = makeComment({
        authorId: 'owner-uuid-1234-5678-abcd-ef12',
      });
      commentRepo.findById.mockResolvedValue(comment);

      await expect(
        service.remove(comment.id, {
          userId: 'other-uuid-1234-5678-abcd-ef12',
          login: 'editor',
          role: UserRole.EDITOR,
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('allows EDITOR to delete their own comment', async () => {
      const authorId = 'editor-uuid-1234-5678-abcd-ef12';
      const comment = makeComment({ authorId });
      commentRepo.findById.mockResolvedValue(comment);
      commentRepo.delete.mockResolvedValue(undefined);

      await expect(
        service.remove(comment.id, {
          userId: authorId,
          login: 'editor',
          role: UserRole.EDITOR,
        }),
      ).resolves.not.toThrow();

      expect(commentRepo.delete).toHaveBeenCalledWith(comment.id);
    });

    it('deletes comment when no actor provided', async () => {
      const comment = makeComment();
      commentRepo.findById.mockResolvedValue(comment);
      commentRepo.delete.mockResolvedValue(undefined);

      await service.remove(comment.id);

      expect(commentRepo.delete).toHaveBeenCalledWith(comment.id);
    });
  });

  describe('deleteByArticle', () => {
    it('calls deleteByArticleId on repository', async () => {
      commentRepo.deleteByArticleId.mockResolvedValue(undefined);

      await service.deleteByArticle('article-uuid-1234-5678-abcd-ef12');

      expect(commentRepo.deleteByArticleId).toHaveBeenCalledWith(
        'article-uuid-1234-5678-abcd-ef12',
      );
    });
  });

  describe('deleteByAuthor', () => {
    it('calls deleteByAuthorId on repository', async () => {
      commentRepo.deleteByAuthorId.mockResolvedValue(undefined);

      await service.deleteByAuthor('author-uuid-1234-5678-abcd-ef12');

      expect(commentRepo.deleteByAuthorId).toHaveBeenCalledWith(
        'author-uuid-1234-5678-abcd-ef12',
      );
    });
  });
});

import { Injectable } from '@nestjs/common';
import { Article } from '../article.entity';
import { IArticleRepository } from './article-repository.interface';

@Injectable()
export class InMemoryArticleRepository implements IArticleRepository {
  private articles: Article[] = [];

  findAll(): Article[] {
    return this.articles;
  }

  findById(id: string): Article | undefined {
    return this.articles.find((a) => a.id === id);
  }

  save(article: Article): Article {
    const idx = this.articles.findIndex((a) => a.id === article.id);
    if (idx === -1) {
      this.articles.push(article);
    } else {
      this.articles[idx] = article;
    }
    return article;
  }

  delete(id: string): void {
    this.articles = this.articles.filter((a) => a.id !== id);
  }

  findByAuthorId(authorId: string): Article[] {
    return this.articles.filter((a) => a.authorId === authorId);
  }

  findByCategoryId(categoryId: string): Article[] {
    return this.articles.filter((a) => a.categoryId === categoryId);
  }
}

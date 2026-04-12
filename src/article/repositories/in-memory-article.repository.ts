import { Injectable } from '@nestjs/common';
import { Article } from '../article.entity';
import { ArticleFilter } from '../article.service';
import { IArticleRepository } from './article-repository.interface';

@Injectable()
export class InMemoryArticleRepository implements IArticleRepository {
  private articles: Article[] = [];

  findAll(filter: ArticleFilter = {}): Promise<Article[]> {
    let result = this.articles;
    if (filter.status)
      result = result.filter((a) => a.status === filter.status);
    if (filter.categoryId)
      result = result.filter((a) => a.categoryId === filter.categoryId);
    if (filter.tag) result = result.filter((a) => a.tags.includes(filter.tag!));
    return Promise.resolve(result);
  }

  findById(id: string): Promise<Article | undefined> {
    return Promise.resolve(this.articles.find((a) => a.id === id));
  }

  save(article: Article): Promise<Article> {
    const idx = this.articles.findIndex((a) => a.id === article.id);
    if (idx === -1) {
      this.articles.push(article);
    } else {
      this.articles[idx] = article;
    }
    return Promise.resolve(article);
  }

  delete(id: string): Promise<void> {
    this.articles = this.articles.filter((a) => a.id !== id);
    return Promise.resolve();
  }
}

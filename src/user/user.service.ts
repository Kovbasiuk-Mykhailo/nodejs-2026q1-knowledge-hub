import {
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { User } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UserRole } from '../common/enums/user-role.enum';
import { ArticleService } from '../article/article.service';
import { CommentService } from '../comment/comment.service';
import {
  IUserRepository,
  USER_REPOSITORY,
} from './repositories/user-repository.interface';
import {
  ListQuery,
  PaginatedResult,
  applyListQuery,
} from '../common/dto/list-query';

type SafeUser = Omit<User, 'password'>;

@Injectable()
export class UserService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(forwardRef(() => ArticleService))
    private readonly articleService: ArticleService,
    @Inject(forwardRef(() => CommentService))
    private readonly commentService: CommentService,
  ) {}

  private omitPassword(user: User): SafeUser {
    return {
      id: user.id,
      login: user.login,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  findAll(query: ListQuery = {}): SafeUser[] | PaginatedResult<SafeUser> {
    const users = this.userRepository.findAll().map(this.omitPassword);
    return applyListQuery(users, query);
  }

  findOne(id: string): SafeUser {
    const user = this.userRepository.findById(id);
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return this.omitPassword(user);
  }

  create(dto: CreateUserDto): SafeUser {
    const now = Date.now();
    const user: User = {
      id: randomUUID(),
      login: dto.login,
      password: dto.password,
      role: dto.role ?? UserRole.VIEWER,
      createdAt: now,
      updatedAt: now,
    };
    this.userRepository.save(user);
    return this.omitPassword(user);
  }

  updatePassword(id: string, dto: UpdatePasswordDto): SafeUser {
    const user = this.userRepository.findById(id);
    if (!user) throw new NotFoundException(`User ${id} not found`);
    if (user.password !== dto.oldPassword) {
      throw new ForbiddenException('Old password is incorrect');
    }
    user.password = dto.newPassword;
    user.updatedAt = Date.now();
    this.userRepository.save(user);
    return this.omitPassword(user);
  }

  remove(id: string): void {
    const user = this.userRepository.findById(id);
    if (!user) throw new NotFoundException(`User ${id} not found`);
    this.articleService.nullifyAuthor(id);
    this.commentService.deleteByAuthor(id);
    this.userRepository.delete(id);
  }
}

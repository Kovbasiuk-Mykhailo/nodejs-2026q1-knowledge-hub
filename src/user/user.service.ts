import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundError,
  ValidationError,
  ForbiddenError,
} from '../common/errors/app-errors';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import { User } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UserRole } from '../common/enums/user-role.enum';
import {
  IUserRepository,
  USER_REPOSITORY,
} from './repositories/user-repository.interface';
import { ListQuery, PaginatedResult } from '../common/dto/list-query';

type SafeUser = Omit<User, 'password'>;

@Injectable()
export class UserService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
  ) {}

  private omitPassword(user: User): SafeUser {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...safe } = user;
    return safe;
  }

  async findAll(
    query: ListQuery = {},
  ): Promise<SafeUser[] | PaginatedResult<SafeUser>> {
    const result = await this.userRepository.findAll(query);
    if (Array.isArray(result)) {
      return result.map(this.omitPassword);
    }
    return { ...result, data: result.data.map(this.omitPassword) };
  }

  async findByLogin(login: string): Promise<User | undefined> {
    return this.userRepository.findByLogin(login);
  }

  async findOne(id: string): Promise<SafeUser> {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundError(`User ${id} not found`);
    return this.omitPassword(user);
  }

  async create(dto: CreateUserDto): Promise<SafeUser> {
    const existing = await this.userRepository.findByLogin(dto.login);
    if (existing) {
      throw new ValidationError(`Login '${dto.login}' is already taken`);
    }
    const salt = Number(process.env.CRYPT_SALT) || 10;
    const hashedPassword = await bcrypt.hash(dto.password, salt);
    const now = Date.now();
    const user: User = {
      id: randomUUID(),
      login: dto.login,
      password: hashedPassword,
      role: dto.role ?? UserRole.VIEWER,
      createdAt: now,
      updatedAt: now,
    };
    const saved = await this.userRepository.save(user);
    return this.omitPassword(saved);
  }

  async updatePassword(id: string, dto: UpdatePasswordDto): Promise<SafeUser> {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundError(`User ${id} not found`);
    const isMatch = await bcrypt.compare(dto.oldPassword, user.password);
    if (!isMatch) {
      throw new ForbiddenError('Old password is incorrect');
    }
    const salt = Number(process.env.CRYPT_SALT) || 10;
    user.password = await bcrypt.hash(dto.newPassword, salt);
    user.updatedAt = Date.now();
    const saved = await this.userRepository.save(user);
    return this.omitPassword(saved);
  }

  async remove(id: string): Promise<void> {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundError(`User ${id} not found`);
    await this.userRepository.delete(id);
  }
}

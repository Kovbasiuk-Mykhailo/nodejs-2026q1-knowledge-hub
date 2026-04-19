import { User } from '../user.entity';
import { ListQuery, PaginatedResult } from '../../common/dto/list-query';

export const USER_REPOSITORY = 'USER_REPOSITORY';

export interface IUserRepository {
  findAll(query?: ListQuery): Promise<User[] | PaginatedResult<User>>;
  findById(id: string): Promise<User | undefined>;
  findByLogin(login: string): Promise<User | undefined>;
  save(user: User): Promise<User>;
  delete(id: string): Promise<void>;
}

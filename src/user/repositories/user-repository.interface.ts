import { User } from '../user.entity';

export const USER_REPOSITORY = 'USER_REPOSITORY';

export interface IUserRepository {
  findAll(): User[];
  findById(id: string): User | undefined;
  save(user: User): User;
  delete(id: string): void;
  /** Cascade: set authorId to null on matching articles */
  findByIds(ids: string[]): User[];
}

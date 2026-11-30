import { Injectable, NotFoundException } from '@nestjs/common';
import { UserResponseDto } from './dto/user-response.dto';
import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async findByEmail(email: string) {
    return this.usersRepository.findByEmail(email.toLowerCase().trim());
  }

  async findByIdOrThrow(id: string): Promise<UserResponseDto> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return UserResponseDto.fromEntity(user);
  }

  async create(data: {
    email: string;
    passwordHash: string;
    name: string;
  }): Promise<UserResponseDto> {
    const user = await this.usersRepository.create({
      ...data,
      email: data.email.toLowerCase().trim(),
    });
    return UserResponseDto.fromEntity(user);
  }
}
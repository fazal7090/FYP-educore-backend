import { Role } from '../generated/client.js';

export type CreateUserInput = {
  email: string;
  passwordHash: string;
  name: string;
  role: Role
};

export type User = {
  id: string;
  email: string;
    passwordHash: string;
  name: string | null;
  role: Role;
};
import { BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { UserRepository } from './infrastructure/user.repository';
import { UsersService } from './users.service';

/**
 * Perfil propio y cambio de contraseña (Enterprise Elite):
 * - PATCH /users/me solo cambia el nombre del propio usuario.
 * - POST /auth/change-password verifica la actual con bcrypt y
 *   hashea la nueva con 10 rounds; con la actual incorrecta, 400.
 * Usa el UsersService real con el repositorio simulado: no necesita
 * MongoDB y usa bcryptjs real (el mismo que en producción).
 */
describe('UsersService — perfil y cambio de contraseña', () => {
  const baseDoc = {
    _id: 'user-1',
    name: 'Hilder Arce',
    email: 'hilder@negocio.com',
    role: 'OWNER',
    isActive: true,
    createdAt: new Date('2026-12-11T10:00:00Z'),
    updatedAt: new Date('2026-12-11T10:00:00Z'),
  };

  let service: UsersService;
  let repo: jest.Mocked<UserRepository>;

  beforeEach(async () => {
    const passwordHash = await bcrypt.hash('Actual123', 10);
    repo = {
      findById: jest.fn().mockResolvedValue({ ...baseDoc }),
      findByIdWithPassword: jest
        .fn()
        .mockResolvedValue({ ...baseDoc, passwordHash }),
      updateName: jest
        .fn()
        .mockImplementation((_id: string, name: string) =>
          Promise.resolve({ ...baseDoc, name }),
        ),
      updatePasswordHash: jest.fn().mockResolvedValue({ ...baseDoc }),
    } as unknown as jest.Mocked<UserRepository>;
    service = new UsersService(repo);
  });

  it('updateProfile cambia solo el nombre y nunca devuelve passwordHash', async () => {
    const out = await service.updateProfile('user-1', 'Hilder Nuevo');
    expect(out.name).toBe('Hilder Nuevo');
    expect(out.email).toBe('hilder@negocio.com');
    expect(out.role).toBe('OWNER');
    expect('passwordHash' in out).toBe(false);
    expect(repo.updateName).toHaveBeenCalledWith('user-1', 'Hilder Nuevo');
  });

  it('changePassword con la actual correcta hashea la nueva con 10 rounds', async () => {
    await service.changePassword('user-1', 'Actual123', 'Nueva456');
    expect(repo.updatePasswordHash).toHaveBeenCalledTimes(1);
    const hash = (repo.updatePasswordHash as jest.Mock).mock.calls[0][1] as string;
    expect(hash).toMatch(/^\$2b\$10\$/);
    expect(await bcrypt.compare('Nueva456', hash)).toBe(true);
  });

  it('changePassword con la actual incorrecta lanza 400 y no guarda nada', async () => {
    await expect(
      service.changePassword('user-1', 'Equivocada1', 'Nueva456'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.updatePasswordHash).not.toHaveBeenCalled();
  });
});

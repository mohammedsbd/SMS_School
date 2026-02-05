import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prismaService: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return false;
    }

    // Get direct user permissions
    const directPermissions = user.permissions || [];

    // Get role-based permissions
    const rolePermissions = await this.prismaService.rolePermission.findMany({
      where: { role: user.role },
      include: { permission: true },
    });
    const rolePermissionNames = rolePermissions.map(
      (rp) => rp.permission.name,
    );

    // Combine both direct and role-based permissions
    const allPermissions = [
      ...directPermissions,
      ...rolePermissionNames,
    ];

    return requiredPermissions.every((permission) =>
      allPermissions.includes(permission),
    );
  }
}

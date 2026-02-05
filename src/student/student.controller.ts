import { Controller, Get, Put, UseGuards, Request, Body } from '@nestjs/common';
import { StudentService } from './student.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/types/role.enum';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';

@Controller('student')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class StudentController {
  constructor(private readonly studentService: StudentService) {}

  @Get('profile')
  @Roles(Role.STUDENT)
  @Permissions('view_students')
  async getMyProfile(@Request() req) {
    return this.studentService.getStudentProfile(req.user.id);
  }

  @Put('profile')
  @Roles(Role.STUDENT)
  @Permissions('update_students')
  async updateMyProfile(
    @Request() req,
    @Body() body: {
      address?: string;
      phone?: string;
      emergencyContact?: string;
    },
  ) {
    return this.studentService.updateStudentProfile(req.user.id, body);
  }
}

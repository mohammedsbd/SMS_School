import { Controller, Get, Put, Delete, Query, Param, UseGuards, Request, Body } from '@nestjs/common';
import { RegistrarService } from './registrar.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/types/role.enum';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { EnrollmentStatus } from '@prisma/client';

@Controller('registrar')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class RegistrarController {
  constructor(private readonly registrarService: RegistrarService) {}

  // Enrollment Management
  @Get('enrollments')
  @Roles(Role.REGISTRAR)
  @Permissions('view_students')
  async getEnrollmentRequests(
    @Request() req,
    @Query('status') status?: EnrollmentStatus,
    @Query('academicYear') academicYear?: string,
    @Query('className') className?: string,
  ) {
    if (!req.user.schoolId) {
      throw new Error('Registrar is not associated with any school');
    }

    return this.registrarService.getEnrollmentRequests(
      req.user.schoolId,
      { status, academicYear, className }
    );
  }

  @Put('enrollments/:id/status')
  @Roles(Role.REGISTRAR)
  @Permissions('update_students')
  async updateEnrollmentStatus(
    @Request() req,
    @Param('id') id: string,
    @Body() body: {
      status: EnrollmentStatus;
      rejectionReason?: string;
      className?: string;
      section?: string;
      rollNumber?: string;
    },
  ) {
    if (!req.user.schoolId) {
      throw new Error('Registrar is not associated with any school');
    }

    return this.registrarService.updateEnrollmentStatus(
      id,
      req.user.schoolId,
      body.status,
      body.rejectionReason,
      body.className,
      body.section,
      body.rollNumber,
    );
  }

  // Enrolled Students Directory
  @Get('students')
  @Roles(Role.REGISTRAR)
  @Permissions('view_students')
  async getEnrolledStudents(
    @Request() req,
    @Query('search') search?: string,
    @Query('className') className?: string,
    @Query('section') section?: string,
    @Query('academicYear') academicYear?: string,
  ) {
    if (!req.user.schoolId) {
      throw new Error('Registrar is not associated with any school');
    }

    return this.registrarService.getEnrolledStudents(
      req.user.schoolId,
      { search, className, section, academicYear }
    );
  }

  @Get('students/:id')
  @Roles(Role.REGISTRAR)
  @Permissions('view_students')
  async getStudentProfile(@Request() req, @Param('id') studentId: string) {
    if (!req.user.schoolId) {
      throw new Error('Registrar is not associated with any school');
    }

    return this.registrarService.getStudentProfile(studentId, req.user.schoolId);
  }

  @Put('students/:id')
  @Roles(Role.REGISTRAR)
  @Permissions('update_students')
  async updateStudentProfile(
    @Request() req,
    @Param('id') studentId: string,
    @Body() body: {
      address?: string;
      phone?: string;
      emergencyContact?: string;
      guardianName?: string;
      guardianPhone?: string;
      guardianEmail?: string;
      className?: string;
      section?: string;
      rollNumber?: string;
    },
  ) {
    if (!req.user.schoolId) {
      throw new Error('Registrar is not associated with any school');
    }

    return this.registrarService.updateStudentProfile(
      studentId,
      req.user.schoolId,
      body,
    );
  }

  @Delete('students/:id')
  @Roles(Role.REGISTRAR)
  @Permissions('delete_students')
  async deleteStudent(@Request() req, @Param('id') studentId: string) {
    if (!req.user.schoolId) {
      throw new Error('Registrar is not associated with any school');
    }

    return this.registrarService.deleteStudent(studentId, req.user.schoolId);
  }

  @Get('enrollments/:id')
  @Roles(Role.REGISTRAR)
  @Permissions('view_students')
  async getEnrollmentById(@Request() req, @Param('id') enrollmentId: string) {
    if (!req.user.schoolId) {
      throw new Error('Registrar is not associated with any school');
    }

    const enrollment = await this.registrarService.getEnrollmentById(enrollmentId, req.user.schoolId);
    if (!enrollment) {
      throw new Error('Enrollment not found or access denied');
    }

    return enrollment;
  }

  @Delete('enrollments/:id')
  @Roles(Role.REGISTRAR)
  @Permissions('delete_students')
  async deleteEnrollment(@Request() req, @Param('id') enrollmentId: string) {
    if (!req.user.schoolId) {
      throw new Error('Registrar is not associated with any school');
    }

    return this.registrarService.deleteEnrollment(enrollmentId, req.user.schoolId);
  }

  @Get('academic-years')
  @Roles(Role.REGISTRAR)
  @Permissions('view_students')
  async getAcademicYears(@Request() req) {
    if (!req.user.schoolId) {
      throw new Error('Registrar is not associated with any school');
    }

    return this.registrarService.getAcademicYears(req.user.schoolId);
  }

  @Get('classes')
  @Roles(Role.REGISTRAR)
  @Permissions('view_students')
  async getClasses(
    @Request() req,
    @Query('academicYear') academicYear?: string,
  ) {
    if (!req.user.schoolId) {
      throw new Error('Registrar is not associated with any school');
    }

    return this.registrarService.getClasses(req.user.schoolId, academicYear);
  }
}


import { Controller, Post, Get, Put, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { EnrollmentService } from './enrollment.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/types/role.enum';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { EnrollmentStatus } from '@prisma/client';

@Controller('enrollments')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class EnrollmentController {
  constructor(private readonly enrollmentService: EnrollmentService) {}

  @Post()
  @Roles(Role.STUDENT)
  async createEnrollment(
    @Request() req,
    @Body() body: {
      schoolId: string;
      academicYear: string;
      grade: number;
      personalDetails: {
        dateOfBirth?: string;
        gender?: string;
        address?: string;
        phone?: string;
        emergencyContact?: string;
      };
      guardianDetails: {
        guardianName?: string;
        guardianPhone?: string;
        guardianEmail?: string;
      };
      documents?: any;
    },
  ) {
    return this.enrollmentService.createEnrollmentWithProfile(
      req.user.id,
      body.schoolId,
      body.academicYear,
      body.grade,
      body.personalDetails,
      body.guardianDetails,
      body.documents,
    );
  }

  @Get()
  @Roles(Role.REGISTRAR)
  @Permissions('view_students')
  async getEnrollmentsBySchool(@Request() req) {
    if (!req.user.schoolId) {
      throw new Error('User is not associated with any school');
    }
    return this.enrollmentService.getEnrollmentsBySchoolId(req.user.schoolId);
  }

  @Get('my')
  @Roles(Role.STUDENT)
  @Permissions('view_students')
  async getMyEnrollments(@Request() req) {
    return this.enrollmentService.getEnrollmentsByStudentId(req.user.id);
  }

  @Get(':id')
  @Roles(Role.REGISTRAR, Role.STUDENT)
  @Permissions('view_students')
  async getEnrollment(@Request() req, @Param('id') id: string) {
    const enrollment = await this.enrollmentService.getEnrollmentById(id);

    if (!enrollment) {
      throw new Error('Enrollment not found');
    }

    // Check if user has access to this enrollment
    if (req.user.role === Role.REGISTRAR) {
      if (!req.user.schoolId || enrollment.schoolId !== req.user.schoolId) {
        throw new Error('Enrollment not found');
      }
    } else if (req.user.role === Role.STUDENT) {
      if (enrollment.studentId !== req.user.id) {
        throw new Error('Enrollment not found');
      }
      // Students cannot see grade after approval
      if (enrollment.status === 'APPROVED') {
        const { grade, ...enrollmentWithoutGrade } = enrollment as any;
        return enrollmentWithoutGrade;
      }
    }

    return enrollment;
  }

  @Put(':id/status')
  @Roles(Role.REGISTRAR)
  @Permissions('update_students')
  async updateEnrollmentStatus(
    @Request() req,
    @Param('id') id: string,
    @Body() body: { status: EnrollmentStatus; rejectionReason?: string },
  ) {
    const enrollment = await this.enrollmentService.getEnrollmentById(id);

    if (!enrollment) {
      throw new Error('Enrollment not found');
    }

    // Check if enrollment belongs to the user's school
    if (!req.user.schoolId || enrollment.schoolId !== req.user.schoolId) {
      throw new Error('Enrollment not found');
    }

    // Prevent changing grade after approval
    if (enrollment.status === 'APPROVED') {
      throw new Error('Cannot change status of approved enrollment');
    }

    return this.enrollmentService.updateEnrollmentStatus(
      id,
      body.status,
      body.rejectionReason,
    );
  }

  @Put(':id/placement')
  @Roles(Role.REGISTRAR)
  @Permissions('update_students')
  async updateEnrollmentAcademicPlacement(
    @Request() req,
    @Param('id') id: string,
    @Body() body: { className?: string; section?: string },
  ) {
    const enrollment = await this.enrollmentService.getEnrollmentById(id);
    
    if (!enrollment) {
      throw new Error('Enrollment not found');
    }
    
    // Check if enrollment belongs to the user's school
    if (!req.user.schoolId || enrollment.schoolId !== req.user.schoolId) {
      throw new Error('Enrollment not found');
    }
    
    return this.enrollmentService.updateEnrollmentAcademicPlacement(
      id,
      body.className,
      body.section,
    );
  }

  @Delete(':id')
  @Roles(Role.REGISTRAR)
  @Permissions('delete_students')
  async deleteEnrollment(@Request() req, @Param('id') id: string) {
    const enrollment = await this.enrollmentService.getEnrollmentById(id);
    
    if (!enrollment) {
      throw new Error('Enrollment not found');
    }
    
    // Check if enrollment belongs to the user's school
    if (!req.user.schoolId || enrollment.schoolId !== req.user.schoolId) {
      throw new Error('Enrollment not found');
    }
    
    return this.enrollmentService.deleteEnrollment(id);
  }
}

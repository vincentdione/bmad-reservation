import { Controller, Get, Post, Patch, Delete, Param, Query, Body } from '@nestjs/common';
import { AdminService } from './admin.service';
import { Roles } from '../../core/decorators/roles.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';

@Roles('ADMIN', 'SUPER_ADMIN')
@Controller({ path: 'admin', version: '1' })
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ─── Stats ──────────────────────────────────────────
  @Get('stats')
  getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  // ─── Users ──────────────────────────────────────────
  @Get('users')
  listUsers(@Query('cursor') cursor?: string, @Query('limit') limit?: number, @Query('role') role?: string) {
    return this.adminService.listUsers(cursor, limit, role);
  }

  @Get('users/:id')
  getUserDetails(@Param('id') id: string) {
    return this.adminService.getUserDetails(id);
  }

  @Patch('users/:id/role')
  updateUserRole(@Param('id') id: string, @Body('role') role: string) {
    return this.adminService.updateUserRole(id, role);
  }

  @Delete('users/:id')
  deleteUser(@Param('id') id: string) {
    return this.adminService.deleteUser(id);
  }

  // ─── Properties ─────────────────────────────────────
  @Get('properties')
  listProperties(@Query('status') status?: string, @Query('cursor') cursor?: string, @Query('limit') limit?: number) {
    return this.adminService.listProperties(status, cursor, limit);
  }

  @Patch('properties/:id/moderate')
  moderateProperty(@Param('id') id: string, @Body('status') status: string, @Body('reason') reason?: string) {
    return this.adminService.moderateProperty(id, status, reason);
  }

  @Delete('properties/:id')
  deleteProperty(@Param('id') id: string) {
    return this.adminService.deleteProperty(id);
  }

  // ─── Disputes ───────────────────────────────────────
  @Get('disputes')
  listDisputes(@Query('status') status?: string, @Query('cursor') cursor?: string, @Query('limit') limit?: number) {
    return this.adminService.listDisputes(status, cursor, limit);
  }

  @Post('disputes/:id/resolve')
  resolveDispute(
    @Param('id') id: string,
    @CurrentUser('sub') moderatorId: string,
    @Body() data: { status: string; resolution: string; outcome?: string; refundAmount?: number },
  ) {
    return this.adminService.resolveDispute(id, moderatorId, data);
  }

  // ─── Reports ────────────────────────────────────────
  @Get('reports')
  listReports(@Query('status') status?: string, @Query('cursor') cursor?: string, @Query('limit') limit?: number) {
    return this.adminService.listReports(status, cursor, limit);
  }

  @Post('reports/:id/resolve')
  resolveReport(
    @Param('id') id: string,
    @CurrentUser('sub') moderatorId: string,
    @Body('resolution') resolution: string,
    @Body('actionTaken') actionTaken?: string,
  ) {
    return this.adminService.resolveReport(id, moderatorId, resolution, actionTaken);
  }

  // ─── Audit Logs ─────────────────────────────────────
  @Get('audit-logs')
  getAuditLogs(@Query('cursor') cursor?: string, @Query('limit') limit?: number) {
    return this.adminService.getAuditLogs(cursor, limit);
  }
}

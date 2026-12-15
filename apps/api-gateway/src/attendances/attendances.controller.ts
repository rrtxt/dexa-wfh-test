import { ATTENDANCE_PATTERNS, ATTENDANCE_SERVICE, attendancePageSchema, attendanceSchema, attendanceWithEmployeePageSchema, EMPLOYEE_PATTERNS, EMPLOYEE_SERVICE, listAttendanceSchema } from "@app/contracts";
import type { AttendanceRecord, AuthUser, EmployeeSummary, ListAttendanceQuery, Page } from "@app/contracts";
import { Can } from "@nestjs/authorization";
import { BadRequestException, Controller, ForbiddenException, Get, Inject, Post, Query, UploadedFile, UseInterceptors } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { InjectDisk, StorageDisk, uploadToDisk } from "@nestjs/storage";
import type { StoredUpload } from "@nestjs/storage";
import { RolePolicy } from "../auth/role.policy.js";
import { CurrentUser } from "@nestjs/authentication";
import { FileInterceptor } from '@nestjs/platform-express'
import { randomUUID } from "node:crypto";
import { sendRpc } from "../common/send-rpc.js";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ApiErrors } from "../common/api-errors.decorator.js";

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

@ApiTags('attendances')
@ApiBearerAuth()
@ApiErrors(401, 403)
@Controller('attendances')
export class AttendancesController {
  constructor(
    @Inject(ATTENDANCE_SERVICE) private readonly attendances: ClientProxy,
    @Inject(EMPLOYEE_SERVICE) private readonly employees: ClientProxy,
    @InjectDisk('photos') private readonly photos: StorageDisk
  ) { }

  @Post()
  @Can(RolePolicy, 'EmployeeOnly')
  @UseInterceptors(FileInterceptor('photo', {
    storage: uploadToDisk({
      disk: 'photos',
      contentTypes: PHOTO_TYPES,
      key: (file) => `attendances/${new Date().toISOString().slice(0, 7)}/${randomUUID()}${file.extension}`,
    }),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 }
  }))
  @ApiOperation({ summary: 'Check in for today with a photo (employee)', description: 'The date and time are taken from the server. One check-in per working day.' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['photo'],
      properties: { photo: { type: 'string', format: 'binary', description: 'JPEG, PNG or WebP, up to 5 MB' } },
    },
  })
  @ApiCreatedResponse({ standardSchema: attendanceSchema })
  @ApiErrors(400, 409, 413)
  async clock_in(@CurrentUser() user: AuthUser, @UploadedFile() photo: StoredUpload | undefined) {
    if (!photo) throw new BadRequestException('photo is required')
    try {
      if (!user.employeeId) throw new ForbiddenException('This account is not linked to an employee')
      const record = await sendRpc<AttendanceRecord>(this.attendances, ATTENDANCE_PATTERNS.CREATE, {
        employeeId: user.employeeId,
        photoKey: photo.key,
      })
      return this.withPhotoUrl(record)
    } catch (e) {
      await this.photos.delete(photo.key)
      throw e
    }
  }

  @Get('me')
  @Can(RolePolicy, 'EmployeeOnly')
  @ApiOperation({ summary: 'Your own attendance history (employee)', description: '`employeeId` is ignored here: it is always your own.' })
  @ApiOkResponse({ standardSchema: attendancePageSchema })
  @ApiErrors(400)
  async mine(@CurrentUser() user: AuthUser, @Query({ schema: listAttendanceSchema }) query: ListAttendanceQuery) {
    if (!user.employeeId) throw new ForbiddenException('This account is not linked to an employee')
    const page = await sendRpc<Page<AttendanceRecord>>(this.attendances, ATTENDANCE_PATTERNS.FIND_ALL, {
      ...query,
      employeeId: user.employeeId,
    })

    return { ...page, items: await Promise.all(page.items.map((a) => this.withPhotoUrl(a))) }
  }

  @Get()
  @Can(RolePolicy, 'AdminOnly')
  @ApiOperation({ summary: 'All attendance, with employee details (admin, view only)' })
  @ApiOkResponse({ standardSchema: attendanceWithEmployeePageSchema })
  @ApiErrors(400)
  async all(@Query({ schema: listAttendanceSchema }) query: ListAttendanceQuery) {
    const page = await sendRpc<Page<AttendanceRecord>>(this.attendances, ATTENDANCE_PATTERNS.FIND_ALL, query)
    const ids = [...new Set(page.items.map((a) => a.employeeId))]
    const employees = await sendRpc<EmployeeSummary[]>(this.employees, EMPLOYEE_PATTERNS.FIND_BY_IDS, { ids })
    const byId = new Map(employees.map((e) => [e.id, e]))

    return {
      ...page,
      items: await Promise.all(page.items.map(async (a) => ({
        ...(await this.withPhotoUrl(a)),
        employee: byId.get(a.employeeId) ?? null,
      }))),
    }
  }

  private async withPhotoUrl(a: AttendanceRecord) {
    return { ...a, photoUrl: await this.photos.signedUrl(a.photoKey, { expiresIn: '15m', disposition: 'inline' }) };
  }

}

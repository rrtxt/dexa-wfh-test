import { AuthUser, CreateAttendance, ListAttendanceQuery } from '@app/contracts';
import { Injectable } from '@nestjs/common';
import { Attendance } from './attendance.entity.js';
import { InjectRepository } from '@nestjs/typeorm'
import { Between, FindOptionsWhere, LessThanOrEqual, MoreThanOrEqual, QueryFailedError, Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';

const isDuplicate = (e: unknown) =>
  e instanceof QueryFailedError && (e as any).driverError?.code === 'ER_DUP_ENTRY';

const localDate = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

@Injectable()
export class AttendanceServiceService {
  constructor(@InjectRepository(Attendance) private readonly attendances: Repository<Attendance>, private readonly config: ConfigService) { }

  async create({ employeeId, photoKey }: CreateAttendance) {
    try {
      const now = new Date()
      return await this.attendances.save(this.attendances.create({
        employeeId,
        photoKey,
        attendAt: now,
        workDate: localDate(now, this.config.get('APP_TIMEZONE', 'Asia/Jakarta'))
      }))
    } catch (e) {
      if (isDuplicate(e)) throw new RpcException({ statusCode: 409, message: "You have already checked in today" })
      throw e
    }
  }

  async find_all({ employeeId, from, to, page, limit }: ListAttendanceQuery) {
    const where: FindOptionsWhere<Attendance> = {}
    if (employeeId) where.employeeId = employeeId
    if (from && to) where.workDate = Between(from, to)
    else if (from) where.workDate = MoreThanOrEqual(from)
    else if (to) where.workDate = LessThanOrEqual(to)

    const [items, total] = await this.attendances.findAndCount(({
      where, order: { attendAt: 'DESC' }, skip: (page - 1) * limit, take: limit
    }))

    return { items, total, page, limit }
  }
}

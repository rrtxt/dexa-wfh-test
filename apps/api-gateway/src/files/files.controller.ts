import { Public } from "@nestjs/authentication";
import { Controller, Get, Req, Res } from "@nestjs/common";
import { InjectDisk, serveSignedUrl, StorageDisk } from "@nestjs/storage";
import type { Request, Response } from "express";
import { ApiExcludeController } from "@nestjs/swagger";

@Public()
@ApiExcludeController()   // only reached through the signed photoUrl links
@Controller('files')
export class FilesController {
  constructor(@InjectDisk('photos') private readonly photos: StorageDisk) { }

  @Get()
  serve(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return serveSignedUrl(this.photos, { req, res })
  }
}

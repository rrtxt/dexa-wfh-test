import { HttpException, InternalServerErrorException, ServiceUnavailableException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, TimeoutError } from 'rxjs';

export async function sendRpc<T>(client: ClientProxy, pattern: string, data: unknown): Promise<T> {
  try {
    return await firstValueFrom(client.send<T>(pattern, data).pipe(timeout(5000)));
  } catch (err: any) {
    console.log("ERRO: ++++++ ", err)
    if (err instanceof TimeoutError || err?.code === 'ECONNREFUSED')
      throw new ServiceUnavailableException('Service unavailable');
    if (typeof err?.statusCode === 'number') throw new HttpException(err.message, err.statusCode);
    throw new InternalServerErrorException();
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpdateTareaDto } from './dto/update-tarea.dto';
import { CreateTareaDto } from './dto/create-tarea.dto';
import { Tarea } from './entities/tarea.entity';

/** Aquí vive la lógica. El controlador solo recibe la petición y llama al servicio. */
@Injectable()
export class TareaService {
  constructor(@InjectRepository(Tarea) private readonly repo: Repository<Tarea>) {}

  listar() {
    return this.repo.find({ order: { creadaEn: 'DESC' }, take: 100 });
  }

  async obtener(id: string) {
    const tarea = await this.repo.findOneBy({ id });
    if (!tarea) throw new NotFoundException(`No existe la tarea ${id}`);
    return tarea;
  }

  crear(dto: CreateTareaDto) {
    return this.repo.save(this.repo.create(dto));
  }

  async actualizar(id: string, dto: UpdateTareaDto) {
    const tarea = await this.obtener(id);
    Object.assign(tarea, dto);
    return this.repo.save(tarea);
  }

  async eliminar(id: string) {
    const tarea = await this.obtener(id);
    await this.repo.remove(tarea);
  }
}
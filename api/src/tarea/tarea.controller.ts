import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { UpdateTareaDto } from './dto/update-tarea.dto';
import { CreateTareaDto } from './dto/create-tarea.dto';
import { TareaService } from './tarea.service';

// Rutas finales (con el prefijo global /api):
//   GET    /api/tareas         lista
//   GET    /api/tareas/:id     una tarea
//   POST   /api/tareas         { "titulo": "..." }
//   PATCH  /api/tareas/:id     { "titulo"?: "...", "completada"?: true }
//   DELETE /api/tareas/:id
@Controller('tareas')
export class TareaController {
  constructor(private readonly servicio: TareaService) {}

  @Get()
  listar() {
    return this.servicio.listar();
  }

  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.obtener(id);
  }

  @Post()
  crear(@Body() dto: CreateTareaDto) {
    return this.servicio.crear(dto);
  }

  @Patch(':id')
  actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTareaDto) {
    return this.servicio.actualizar(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  eliminar(@Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.eliminar(id);
  }
}
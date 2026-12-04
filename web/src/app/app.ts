import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../environments/environment';

interface Tarea { id: string; titulo: string; creadaEn: string; }

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  template: `
    <header>
      <strong>Laboratorio Azure · Tareas</strong>
      <span class="estado" [class.mal]="!estadoApi().startsWith('ok')">API: {{ estadoApi() }}</span>
    </header>
    <main>
      <form (ngSubmit)="crear()" class="formulario">
        <input name="titulo" [(ngModel)]="titulo" placeholder="Nueva tarea" autocomplete="off" />
        <button type="submit">Agregar</button>
      </form>

      @if (error()) { <p class="error">{{ error() }}</p> }

      <ul class="registros">
        @for (t of tareas(); track t.id) {
          <li>{{ t.titulo }}</li>
        } @empty {
          <li>No hay tareas.</li>
        }
      </ul>
    </main>
  `,
})
export class App {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  readonly tareas = signal<Tarea[]>([]);
  readonly estadoApi = signal('revisando…');
  readonly error = signal('');
  titulo = '';

  constructor() {
    this.http.get<{ status: string; version: string }>(`${this.api}/health`).subscribe({
      next: (r) => this.estadoApi.set(r.status === 'ok' ? `ok · ${r.version}` : r.status),
      error: () => this.estadoApi.set('sin conexión'),
    });
    this.cargar();
  }

  cargar() {
    this.http.get<Tarea[]>(`${this.api}/api/tareas`).subscribe({
      next: (lista) => this.tareas.set(lista),
      error: () => this.error.set('No se pudo cargar la lista. ¿Está corriendo la API?'),
    });
  }

  crear() {
    const titulo = this.titulo.trim();
    if (!titulo) return;
    this.http.post<Tarea>(`${this.api}/api/tareas`, { titulo }).subscribe({
      next: () => {
        this.titulo = '';
        this.error.set('');
        this.cargar();
      },
      error: () => this.error.set('No se pudo guardar la tarea'),
    });
  }
}

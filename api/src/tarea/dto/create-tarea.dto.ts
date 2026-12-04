import { IsString, Length } from 'class-validator';

export class CreateTareaDto {
  @IsString()
  @Length(1, 200)
  titulo!: string;
}
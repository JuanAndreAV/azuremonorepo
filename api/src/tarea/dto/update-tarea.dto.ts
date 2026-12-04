import { IsBoolean, IsOptional, IsString, Length } from 'class-validator';

export class UpdateTareaDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  titulo?: string;

  @IsOptional()
  @IsBoolean()
  completada?: boolean;
}
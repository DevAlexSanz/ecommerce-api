import { Transform, TransformFnParams } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const normalize = ({ value }: TransformFnParams) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class SignUpDto {
  @Transform(normalize)
  @Matches(/^[a-z0-9_.]{3,20}$/, {
    message: 'El username debe tener de 3 a 20 letras, números, "." o "_"',
  })
  username: string;

  @Transform(normalize)
  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  password: string;
}

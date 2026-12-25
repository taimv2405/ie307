import { z } from "zod";

export const idSchema = z.coerce.number().pipe(z.int().positive());

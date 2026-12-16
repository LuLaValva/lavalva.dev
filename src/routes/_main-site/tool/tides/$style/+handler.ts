import { styles } from "../layouts";

export const GET = Run.GET((ctx) =>
  ctx.params.style in styles ? undefined : null,
);

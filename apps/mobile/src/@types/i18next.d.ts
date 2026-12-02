import "i18next";

import type { APP_LANGUAGES } from "@/lib/i18n";

declare module "i18next" {
  interface CustomTypeOptions {
    resources: { translation: (typeof APP_LANGUAGES)["en"]["translation"] };
  }
}

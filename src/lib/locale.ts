import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, type Locale } from "@/lib/constants";
import { getDictionary } from "@/lib/i18n";

export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const raw = store.get(LOCALE_COOKIE)?.value;
  if (raw === "en" || raw === "pt") return raw;
  return DEFAULT_LOCALE;
}

export async function getI18n() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return { locale, dict, t: dict };
}

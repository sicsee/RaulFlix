import Image from "next/image";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getI18n } from "@/lib/locale";
import { verifySessionToken } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { LoginForm } from "@/components/login-form";
import { LoginPosters } from "@/components/login-posters";

export const metadata = { title: "Login" };

export default async function LoginPage() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;
  if (session) redirect("/");

  const { dict, locale } = await getI18n();
  return (
    <main className="min-h-screen bg-[#0a0d12] text-[#f3f1ec] flex flex-col lg:flex-row">
      {/* Poster / atmosphere panel */}
      <div className="relative hidden lg:flex lg:w-[52%] xl:w-[56%] overflow-hidden border-r border-white/[0.06]">
        <div className="absolute inset-0 bg-[linear-gradient(145deg,#17140f_0%,#100f0d_48%,#0a0d12_100%)]" />
        {/* Decorative film frames */}
        <div className="absolute inset-0 p-10 xl:p-14 flex flex-col justify-between">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="RaulFlix"
              width={116}
              height={116}
              className="h-28 w-28 object-contain"
              priority
            />
            <div className="min-w-0">
              <p className="font-display text-[24px] leading-none tracking-tight text-[#f5f1ea]">
                Raul<span className="text-[#e8b44a]">Flix</span>
              </p>
              <p className="mt-1 text-[10px] font-semibold tracking-[0.24em] uppercase text-[#c9a86a]/70">
                Arquivo pessoal
              </p>
            </div>
          </div>

          <div className="max-w-xl">
            <p className="font-display text-[3.2rem] xl:text-[4.2rem] font-semibold leading-[0.98] tracking-tight text-[#f5f1ea]">
              Cada filme.
              <br />
              <span className="text-[#e8b44a]">Duas memórias.</span>
            </p>
            <p className="mt-7 text-[16px] leading-relaxed text-[#a8a39a] max-w-[40ch]">
              O diário de cinema de Nicolas e Ester — notas, favoritos e a história do que vocês assistiram juntos.
            </p>
          </div>

          <div className="flex items-end gap-5">
            <LoginPosters />
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 sm:px-10 relative">
        <LoginForm
          redirectTo="/"
          dict={{
            password: dict.auth.password,
            passwordPlaceholder: dict.auth.passwordPlaceholder,
            login: dict.auth.login,
            or: dict.auth.or,
            loginWithPasskey: dict.auth.loginWithPasskey,
            passkeyHint: dict.auth.secureArea,
            invalidPassword: dict.auth.invalid,
            genericError: dict.auth.loginError,
            httpsRequired: dict.auth.httpsRequired,
            domainRequired: dict.settings.passkeyDomainRequired,
          }}
        />
      </div>
    </main>
  );
}

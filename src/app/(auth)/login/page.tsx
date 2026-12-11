import Image from "next/image";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getI18n } from "@/lib/locale";
import { verifySessionToken } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Login" };

export default async function LoginPage() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;
  if (session) redirect("/");

  const { dict } = await getI18n();

  return (
    <main className="min-h-screen bg-[#0a0d12] text-[#f3f1ec] flex flex-col lg:flex-row">
      {/* Poster / atmosphere panel */}
      <div className="relative hidden lg:flex lg:w-[52%] xl:w-[56%] overflow-hidden border-r border-white/[0.06]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_30%_30%,rgba(232,180,74,0.16),transparent_60%),radial-gradient(ellipse_50%_50%_at_75%_70%,rgba(180,120,50,0.10),transparent_60%),linear-gradient(180deg,#14110d_0%,#0a0d12_100%)]" />
        {/* Decorative film frames */}
        <div className="absolute inset-0 p-10 xl:p-14 flex flex-col justify-between">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="RaulFlix"
              width={88}
              height={88}
              className="h-[88px] w-[88px] object-contain"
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
            {/* abstract poster collage */}
            <div className="flex gap-3 items-end">
              <div className="w-[92px] xl:w-[110px] aspect-[2/3] rounded-md bg-[linear-gradient(180deg,#3a2e1f,#1a1612)] border border-white/[0.08] shadow-[0_18px_50px_rgba(0,0,0,0.5)] rotate-[-4deg] translate-y-2" />
              <div className="w-[100px] xl:w-[120px] aspect-[2/3] rounded-md bg-[linear-gradient(180deg,#5a3a22,#1c1410)] border border-[#e8b44a]/20 shadow-[0_24px_60px_rgba(0,0,0,0.55)] -translate-y-1">
                <div className="w-full h-full rounded-md bg-[radial-gradient(ellipse_at_40%_30%,rgba(232,180,74,0.25),transparent_65%)]" />
              </div>
              <div className="w-[92px] xl:w-[110px] aspect-[2/3] rounded-md bg-[linear-gradient(180deg,#2a2a32,#141418)] border border-white/[0.08] shadow-[0_18px_50px_rgba(0,0,0,0.5)] rotate-[5deg] translate-y-4" />
            </div>
            <div className="pb-4 pl-2 hidden xl:block">
              <p className="font-display text-3xl font-semibold text-[#f3f1ec]">10</p>
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#8a857d] mt-1">a nota máxima</p>
            </div>
          </div>
        </div>

        {/* grain */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.035] mix-blend-overlay" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")` }} />
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 sm:px-10 relative">
        <div className="absolute top-0 left-0 right-0 h-48 bg-[radial-gradient(ellipse_60%_80%_at_50%_0%,rgba(232,180,74,0.08),transparent_70%)] lg:hidden pointer-events-none" />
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

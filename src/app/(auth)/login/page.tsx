import Image from "next/image";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getI18n } from "@/lib/locale";
import { verifySessionToken } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { LoginForm } from "@/components/login-form";
import { getMovieDetails, tmdbPoster } from "@/lib/tmdb";

export const metadata = { title: "Login" };

export default async function LoginPage() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;
  if (session) redirect("/");

  const { dict, locale } = await getI18n();
  const posterMovies = await Promise.all(
    [122906, 378064, 38757].map(async (id) => {
      try {
        return await getMovieDetails(id, locale === "en" ? "en-US" : "pt-BR");
      } catch {
        return null;
      }
    }),
  );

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
            <div className="flex items-end gap-5">
              {posterMovies.map((movie, index) => {
                const poster = tmdbPoster(movie?.poster_path, "w500");
                const title = ["Questão de Tempo", "A Voz do Silêncio", "Enrolados"][index];
                return (
                  <div key={title} className={`relative aspect-[2/3] w-[108px] overflow-hidden rounded-lg border border-white/10 bg-[#201b15] shadow-[0_16px_42px_rgba(0,0,0,0.38)] lg:w-[120px] xl:w-[175px] 2xl:w-[230px] ${index % 2 === 0 ? "-rotate-2" : "rotate-2 translate-y-2"}`}>
                    {poster ? <Image src={poster} alt={`Pôster de ${title}`} fill sizes="(min-width: 1536px) 230px, (min-width: 1280px) 175px, (min-width: 1024px) 120px, 108px" className="object-cover" /> : null}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-3 pb-3 pt-12">
                      <span className="text-sm font-medium text-white">{title}</span>
                    </div>
                  </div>
                );
              })}
            </div>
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

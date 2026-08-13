import SifreForm from "./sifre-form";

export default function SifrePage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div>
        <p className="text-sm font-bold text-[var(--theme-muted)]">Hesap</p>
        <h1 className="text-2xl font-black text-zinc-900">Şifre Değiştir</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Güvenlik için eski şifrenizi doğrulayarak yeni şifre belirleyin.
        </p>
      </div>
      <SifreForm />
    </div>
  );
}

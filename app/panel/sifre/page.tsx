import SifreForm from "./sifre-form";

export default function SifrePage() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col" style={{ gap: "var(--ot-space-6)" }}>
      <div>
        <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, letterSpacing: "var(--ot-text-label-spacing)", textTransform: "uppercase", color: "var(--ot-text-muted)" }}>
          Hesap
        </p>
        <h1 style={{ fontSize: "var(--ot-text-display-size)", fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"], color: "var(--ot-text-primary)", lineHeight: "var(--ot-text-display-lh)" }}>
          Şifre Değiştir
        </h1>
        <p style={{ marginTop: "2px", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
          Güvenlik için eski şifrenizi doğrulayarak yeni şifre belirleyin.
        </p>
      </div>
      <SifreForm />
    </div>
  );
}
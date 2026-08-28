"use client";

import { useActionState, useRef, useEffect, useState } from "react";
import { ustaEkle } from "@/app/actions/ustalar";

const INP_S: React.CSSProperties = {
  border: "1px solid var(--ot-border-subtle)",
  background: "var(--ot-surface-sunken)",
  color: "var(--ot-text-primary)",
  borderRadius: "var(--ot-radius-sm)",
  padding: "8px 12px",
  fontSize: "var(--ot-text-body-size)",
  outline: "none",
  width: "100%",
};

const LBL_S: React.CSSProperties = {
  fontSize: "var(--ot-text-label-size)",
  fontWeight: 700,
  color: "var(--ot-text-secondary)",
  marginBottom: "4px",
  display: "block",
};

export function UstaEkleModal() {
  const [acik, setAcik] = useState(false);
  const [state, formAction, beklemede] = useActionState(ustaEkle, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const oncekiState = useRef(state);

  useEffect(() => {
    if (oncekiState.current !== state && state === undefined) {
      setAcik(false);
      formRef.current?.reset();
    }
    if (state && !state.hata) {
      setAcik(false);
      formRef.current?.reset();
    }
    oncekiState.current = state;
  }, [state]);

  return (
    <>
      <button
        type="button"
        onClick={() => setAcik(true)}
        style={{
          borderRadius: "var(--ot-radius-sm)",
          background: "var(--ot-brand)",
          color: "var(--ot-brand-text)",
          padding: "8px 18px",
          fontSize: "var(--ot-text-label-size)",
          fontWeight: 800,
        }}
        className="transition hover:opacity-90"
      >
        + Usta Ekle
      </button>

      {acik && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(3px)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setAcik(false); }}
        >
          <div
            className="w-full max-w-md rounded-2xl p-6"
            style={{
              background: "var(--ot-surface-raised)",
              border: "1px solid var(--ot-border-subtle)",
              boxShadow: "var(--ot-shadow-lg)",
            }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 style={{ fontSize: "var(--ot-text-heading-size)", fontWeight: "var(--ot-text-heading-weight)" as React.CSSProperties["fontWeight"], color: "var(--ot-text-primary)" }}>
                Yeni Usta Ekle
              </h2>
              <button
                type="button"
                onClick={() => setAcik(false)}
                style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, color: "var(--ot-text-muted)", background: "transparent", border: "none" }}
                className="transition hover:opacity-70"
              >
                ✕
              </button>
            </div>

            <form ref={formRef} action={formAction} className="flex flex-col" style={{ gap: "var(--ot-space-3)" }}>
              <div className="flex flex-col">
                <label style={LBL_S}>Ad Soyad <span style={{ color: "var(--ot-danger)" }}>*</span></label>
                <input name="name" type="text" required placeholder="örn: Mehmet Yılmaz" style={INP_S} />
              </div>

              <div className="flex flex-col">
                <label style={LBL_S}>Kullanıcı Adı <span style={{ color: "var(--ot-danger)" }}>*</span></label>
                <input name="email" type="text" required placeholder="örn: mehmet" style={{ ...INP_S, fontFamily: "monospace" }} />
              </div>

              <div className="flex flex-col">
                <label style={LBL_S}>Şifre <span style={{ color: "var(--ot-danger)" }}>*</span></label>
                <input name="password" type="password" required placeholder="en az 8 karakter, harf ve rakam" style={INP_S} />
              </div>

              {state?.hata && (
                <p style={{ borderRadius: "var(--ot-radius-sm)", padding: "8px 12px", background: "var(--ot-danger-subtle)", color: "var(--ot-danger)", fontSize: "var(--ot-text-label-size)", fontWeight: 600 }}>
                  {state.hata}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAcik(false)}
                  className="flex-1 rounded-lg py-2.5 text-sm font-bold transition hover:opacity-80"
                  style={{ border: "1px solid var(--ot-border-strong)", color: "var(--ot-text-secondary)", background: "transparent" }}
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={beklemede}
                  className="flex-1 rounded-lg py-2.5 text-sm font-bold transition hover:opacity-90 disabled:opacity-60"
                  style={{ background: "var(--ot-brand)", color: "var(--ot-brand-text)" }}
                >
                  {beklemede ? "Ekleniyor..." : "Ustayı Ekle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
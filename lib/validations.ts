import * as z from "zod";

export const GirisSemasi = z.object({
  kullaniciAdi: z.string().trim().min(1, "Kullanıcı adı boş olamaz."),
  sifre: z.string().min(1, "Şifre boş olamaz."),
});

export const UstaOlusturSemasi = z.object({
  ad: z.string().trim().min(2, "Ad en az 2 karakter olmalı."),
  kullaniciAdi: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Kullanıcı adı en az 3 karakter olmalı.")
    .regex(/^[a-z0-9._-]+$/, "Sadece küçük harf, rakam, nokta ve tire kullanın."),
  sifre: z.string().min(4, "Şifre en az 4 karakter olmalı."),
});

export const AracEkleSemasi = z.object({
  plaka: z.string().trim().min(2, "Plaka boş olamaz.").toUpperCase(),
  marka: z.string().trim().min(1, "Marka boş olamaz."),
  model: z.string().trim().min(1, "Model boş olamaz."),
  musteriAdi: z.string().trim().min(1, "Müşteri adı boş olamaz."),
  kilometre: z.coerce.number().int().min(0, "Kilometre 0 veya daha büyük olmalı."),
});

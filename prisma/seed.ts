import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const VARSAYILAN_ISLETME_ADI = "Benim Tamirci Dükkanım";
const VARSAYILAN_YONETICI_EMAIL = "admin";
const VARSAYILAN_YONETICI_SIFRE = "admin123";

async function main() {
  const mevcutYonetici = await prisma.user.findFirst({
    where: { role: "ADMIN" },
  });

  if (mevcutYonetici) {
    console.log("Zaten bir yönetici hesabı var, tohumlama atlanıyor.");
    return;
  }

  const isletme = await prisma.business.create({
    data: { name: VARSAYILAN_ISLETME_ADI },
  });

  const hashlenmisSifre = await bcrypt.hash(VARSAYILAN_YONETICI_SIFRE, 10);

  await prisma.user.create({
    data: {
      name: "Yönetici",
      email: VARSAYILAN_YONETICI_EMAIL,
      password: hashlenmisSifre,
      role: "ADMIN",
      businessId: isletme.id,
    },
  });

  console.log("İlk yönetici hesabı oluşturuldu:");
  console.log(`  Kullanıcı adı: ${VARSAYILAN_YONETICI_EMAIL}`);
  console.log(`  Şifre       : ${VARSAYILAN_YONETICI_SIFRE}`);
  console.log("Giriş yaptıktan sonra bu şifreyi değiştirmeniz önerilir.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

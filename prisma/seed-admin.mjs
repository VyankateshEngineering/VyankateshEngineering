import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || "";
  const rounds = 12;

  if (!email || !password) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required to seed an operator account."
    );
  }
  if (password.length < 12 || password === "admin123") {
    throw new Error(
      "ADMIN_PASSWORD must be at least 12 characters and must not be a weak default."
    );
  }

  const passwordHash = await bcrypt.hash(password, rounds);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      role: "admin",
    },
    create: {
      email,
      passwordHash,
      role: "admin",
    },
  });

  console.log(`Seeded operator user: ${user.email} (id: ${user.id})`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

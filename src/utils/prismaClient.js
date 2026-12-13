// src/utils/prismaClient.js — SATU instance Prisma untuk seluruh backend (pakai: await prisma.<model>.<method>(...))

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient({
  log: ["query"], // tampilkan query SQL di terminal saat belajar; hapus jika terminal terlalu ramai
});

export default prisma;

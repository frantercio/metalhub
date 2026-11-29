"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { organizations, professionalProfiles, users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  SESSION_COOKIE,
  createSessionToken,
  sessionCookieOptions,
  type SessionUser,
} from "@/lib/session";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function registerAction(formData: FormData) {
  const name = text(formData, "name");
  const email = text(formData, "email").toLowerCase();
  const password = text(formData, "password");
  const personType = text(formData, "personType") === "pj" ? "pj" : "pf";
  const role = text(formData, "role") === "professional" ? "professional" : "client";
  const cpfCnpj = text(formData, "cpfCnpj");
  const city = text(formData, "city");
  const state = text(formData, "state").toUpperCase();

  if (!name || !email || !cpfCnpj) {
    redirect(`/cadastrar?erro=${encodeURIComponent("Preencha nome, e-mail e CPF/CNPJ.")}`);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect(`/cadastrar?erro=${encodeURIComponent("Informe um e-mail válido.")}`);
  }
  if (password.length < 8) {
    redirect(`/cadastrar?erro=${encodeURIComponent("A senha precisa ter ao menos 8 caracteres.")}`);
  }

  const db = getDb();
  let error: string | null = null;
  let session: SessionUser | null = null;

  try {
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      error = "Este e-mail já está cadastrado.";
    } else {
      let organizationId: string | null = null;
      if (personType === "pj") {
        const [organization] = await db
          .insert(organizations)
          .values({ name, cnpj: cpfCnpj })
          .returning({ id: organizations.id });
        organizationId = organization.id;
      }

      const [user] = await db
        .insert(users)
        .values({
          name,
          email,
          passwordHash: await hashPassword(password),
          role,
          personType,
          cpfCnpj,
          organizationId,
        })
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
        });

      if (role === "professional") {
        await db.insert(professionalProfiles).values({
          userId: user.id,
          headline: "Profissional de metalurgia",
          city: city || null,
          state: state || null,
          verified: false,
        });
      }

      session = {
        userId: user.id,
        role: user.role,
        name: user.name,
        email: user.email,
      };
      const token = await createSessionToken(session);
      (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
    }
  } catch {
    error = "Não foi possível criar a conta. Verifique os dados e tente novamente.";
  }

  if (error) redirect(`/cadastrar?erro=${encodeURIComponent(error)}`);
  redirect("/painel");
}

export async function loginAction(formData: FormData) {
  const email = text(formData, "email").toLowerCase();
  const password = text(formData, "password");
  const nextParam = text(formData, "next");
  const next = nextParam.startsWith("/") ? nextParam : "/painel";

  if (!email || !password) {
    redirect(`/entrar?erro=${encodeURIComponent("Informe e-mail e senha.")}`);
  }

  const db = getDb();
  let error: string | null = null;
  let session: SessionUser | null = null;

  try {
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      error = "E-mail ou senha inválidos.";
    } else {
      session = { userId: user.id, role: user.role, name: user.name, email: user.email };
      const token = await createSessionToken(session);
      (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
    }
  } catch {
    error = "Não foi possível entrar agora. Tente novamente.";
  }

  if (error) redirect(`/entrar?erro=${encodeURIComponent(error)}`);
  redirect(next);
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/");
}

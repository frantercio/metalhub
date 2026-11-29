import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Client = ReturnType<typeof postgres>;

let client: Client | undefined;

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL não configurada. Copie .env.example para .env.");
  }
  if (!client) {
    client = postgres(url, { max: 5, prepare: false });
  }
  return drizzle(client, { schema });
}

export { schema };

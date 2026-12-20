import "server-only";
import { MongoClient, type Db } from "mongodb";

// Die Verbindung wird einmal aufgebaut und wiederverwendet. In der Entwicklung
// überlebt sie über globalThis das Neuladen von Modulen (Hot Reload).
declare global {
  var __mongoClient: Promise<MongoClient> | undefined;
  var __mongoIndexes: Promise<void> | undefined;
}

function client(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI fehlt in der .env");
  globalThis.__mongoClient ??= new MongoClient(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 8000,
  }).connect();
  return globalThis.__mongoClient;
}

export async function getDb(): Promise<Db> {
  const db = (await client()).db(process.env.MONGODB_DB || "beerpong");
  globalThis.__mongoIndexes ??= ensureIndexes(db).catch((error) => {
    globalThis.__mongoIndexes = undefined;
    throw error;
  });
  await globalThis.__mongoIndexes;
  return db;
}

async function ensureIndexes(db: Db) {
  await Promise.all([
    // Teamnamen sind eindeutig, Groß und Kleinschreibung zählt nicht.
    db
      .collection("teams")
      .createIndex({ name: 1 }, { unique: true, collation: { locale: "de", strength: 2 } }),
    db.collection("games").createIndex({ number: 1 }, { unique: true }),
    // An einem Tisch kann höchstens ein Spiel gleichzeitig laufen.
    db
      .collection("games")
      .createIndex(
        { table: 1 },
        { unique: true, partialFilterExpression: { status: "live" }, name: "one_live_game_per_table" },
      ),
  ]);
}

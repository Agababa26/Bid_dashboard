// One MongoDB connection per server instance (read only: the postbacks collection).
import { MongoClient } from 'mongodb';

let client = null, ready = null;
export async function postbacksCollection() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set in Vercel → Settings → Environment Variables');
  if (!client) client = new MongoClient(uri, { maxPoolSize: 3, serverSelectionTimeoutMS: 15000 });
  if (!ready) ready = client.connect().catch((e) => { ready = null; client = null; throw new Error('MongoDB: ' + e.message + (/timed out|Server selection/i.test(e.message) ? ' → in MongoDB Atlas → Network Access, allow 0.0.0.0/0 (Vercel has no fixed IP)' : '')); });
  await ready;
  return client.db(process.env.MONGO_DB || 'test').collection(process.env.MONGO_COLLECTION || 'postbacks');
}

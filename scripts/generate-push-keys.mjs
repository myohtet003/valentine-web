import { createECDH, randomBytes } from "node:crypto";

const keyPair = createECDH("prime256v1");
keyPair.generateKeys();
console.log(
  "Keep the private key and webhook secret out of GitHub and frontend environment variables.\n",
);
console.log(`VAPID_PUBLIC_KEY=${keyPair.getPublicKey().toString("base64url")}`);
console.log(
  `VAPID_PRIVATE_KEY=${keyPair.getPrivateKey().toString("base64url")}`,
);
console.log(`PUSH_WEBHOOK_SECRET=${randomBytes(32).toString("hex")}`);
console.log("VAPID_SUBJECT=mailto:YOUR_EMAIL_ADDRESS\n");
console.log(
  "Use only VAPID_PUBLIC_KEY as VITE_PUSH_PUBLIC_KEY in Vercel/.env.local. Put the other values in Supabase Edge Function secrets.",
);

import { passcode, json, MAX_BYTES } from "../lib/shared.mjs";

// Tells the site whether uploads are switched on here.
export default async () => {
  const on = Boolean(passcode());
  return json({ uploads: on, passcodeRequired: on, maxBytes: MAX_BYTES });
};

export const config = { path: "/api/config", method: "GET" };

import express, { Express } from "express";
import app, {
  registerBackendRoutes,
  createStandaloneApp,
  type BackendMountOptions
} from "./createApp.js";

// Re-export `express` so the import is retained by the TypeScript compiler.
// This lets Vercel's framework detection recognize this entrypoint as an
// Express application (the app instance itself is created in createApp.ts).
export { express };

export {
  registerBackendRoutes,
  createStandaloneApp,
  type BackendMountOptions,
  app
};
export { connectMongo, closeMongo } from "./config/db.js";
export default app;


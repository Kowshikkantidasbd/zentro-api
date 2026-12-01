export {
  registerBackendRoutes,
  createStandaloneApp,
  normalizeApiUrl,
  ensureDatabaseMiddleware,
  type BackendMountOptions
} from "./createApp.js";
export { connectMongo, closeMongo } from "./config/db.js";
export { default } from "./createApp.js";

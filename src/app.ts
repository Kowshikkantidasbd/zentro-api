import express, { Express } from "express";
import app, {
  registerBackendRoutes,
  createStandaloneApp,
  type BackendMountOptions
} from "./createApp.js";

export {
  registerBackendRoutes,
  createStandaloneApp,
  type BackendMountOptions,
  app
};
export { connectMongo, closeMongo } from "./config/db.js";
export default app;


import { jest } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config({ path: "./.env" });

let app;
let server;

// Import the app module after dotenv is configured
beforeAll(async () => {
  // We need to handle circular import - import server.js without it auto-listen-ing
  // The server.js exports 'app' default but also calls listen() at the bottom
  // We'll import just what we need from the existing modules
});

// Helper to create a fresh app instance for testing
function createTestApp() {
  // Import and configure app for testing
  const connectDB = (await import("./config/db.js")).default;
  connectDB(); // May fail if no real DB, but we'll mock it

  const express = require("express");
  const helmet = require("helmet");
  const cors = require("cors");
  const morgan = require("morgan");
  const expressJson = require("express").json;

  const app = express();
  app.use(helmet());
  app.use(cors({ origin: "*", credentials: true }));
  app.use(morgan("dev"));
  app.use(expressJson());

  // Health check
  app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // 404 handler
  const notFound = (req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    error.statusCode = 404;
    next(error);
  };

  // Error handler
  const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal server error";

    // Invalid MongoDB ObjectId
    if (err.name === "CastError") {
      statusCode = 400;
      message = `Invalid ${err.path}: ${err.value}`;
    }

    // MongoDB duplicate key error
    if (err.code === 11000) {
      statusCode = 409;
      const fields = Object.keys(err.keyPattern || {});
      if (fields.includes("email")) {
        message = "An account with this email already exists";
      } else if (fields.includes("name") && fields.includes("owner")) {
        message = "You already have a service with this name";
      } else {
        message = `Duplicate value for: ${fields.join(", ")}`;
      }
    }

    // Mongoose schema validation error
    if (err.name === "ValidationError") {
      statusCode = 400;
      message = "Validation failed";
    }

    // Zod validation error
    if (err instanceof require("zod").ZodError) {
      statusCode = 400;
      message = "Validation failed";
    }

    const response = { message };
    if (process.env.NODE_ENV === "development") {
      response.stack = err.stack;
    }
    res.status(statusCode).json(response);
  };

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

// Before each test, connect to in-memory DB
beforeEach(async () => {
  // Use mongodb-memory-server
  const { default: MongoMemoryServer } = await import("mongodb-memory-server");
  const mongoServer = new MongoMemoryServer();
  const mongoUri = await mongoServer.getUri();

  // Override process.env.MONGO_URI for the test
  process.env.MONGO_URI = mongoUri;

  // Connect to in-memory MongoDB
  await mongoose.connect(mongoUri);
});

afterEach(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  // Stop mongod if needed
});

export { request, mongoose };

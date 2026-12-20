import mongoose from "mongoose";

const deploymentSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: [true, "Service is required"],
    },
    version: {
      type: String,
      required: [true, "Version is required"],
      trim: true,
    },
    environment: {
      type: String,
      enum: ["prod", "staging", "dev"],
      default: "prod",
    },
    status: {
      type: String,
      enum: ["success", "failed", "rolled_back", "in_progress"],
      required: [true, "Status is required"],
    },
    deployedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    deployedAt: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const Deployment = mongoose.model("Deployment", deploymentSchema);

export default Deployment;

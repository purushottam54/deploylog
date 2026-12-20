import mongoose from "mongoose";

const incidentSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: [true, "Service is required"],
    },
    deployment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Deployment",
      default: null,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["open", "investigating", "resolved"],
      default: "open",
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Automatically set or clear resolvedAt when status changes
incidentSchema.pre("save", function (next) {
  if (this.isModified("status")) {
    if (this.status === "resolved") {
      this.resolvedAt = this.resolvedAt || new Date();
    } else {
      this.resolvedAt = null;
    }
  }
  next();
});

const Incident = mongoose.model("Incident", incidentSchema);

export default Incident;

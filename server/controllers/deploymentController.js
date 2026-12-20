import mongoose from "mongoose";
import Deployment from "../models/Deployment.js";
import Service from "../models/Service.js";

/**
 * GET /api/deployments
 * Lists deployments for the logged-in user with optional filters.
 */
export const getDeployments = async (req, res, next) => {
  try {
    const filter = { deployedBy: req.user._id };
    const { service, environment, status } = req.query;

    if (service) {
      if (!mongoose.Types.ObjectId.isValid(service)) {
        return res.status(400).json({ message: "Invalid service filter ID" });
      }
      filter.service = service;
    }

    if (environment) {
      filter.environment = environment;
    }

    if (status) {
      filter.status = status;
    }

    const deployments = await Deployment.find(filter)
      .populate("service", "name")
      .populate("deployedBy", "name email")
      .sort({ deployedAt: -1, createdAt: -1 });

    res.status(200).json(deployments);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/deployments
 * Logs a new deployment after verifying the referenced service belongs to req.user.
 */
export const createDeployment = async (req, res, next) => {
  try {
    const service = await Service.findById(req.body.service);

    if (!service) {
      return res.status(404).json({ message: "Service not found" });
    }

    if (service.owner.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "You do not have permission to deploy to this service" });
    }

    const deployment = await Deployment.create({
      ...req.body,
      deployedBy: req.user._id,
    });

    await deployment.populate([
      { path: "service", select: "name" },
      { path: "deployedBy", select: "name email" },
    ]);

    res.status(201).json(deployment);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/deployments/:id
 * Updates a deployment owned by the logged-in user.
 */
export const updateDeployment = async (req, res, next) => {
  try {
    const deployment = await Deployment.findOneAndUpdate(
      { _id: req.params.id, deployedBy: req.user._id },
      req.body,
      { new: true, runValidators: true }
    )
      .populate("service", "name")
      .populate("deployedBy", "name email");

    if (!deployment) {
      return res.status(404).json({ message: "Deployment not found" });
    }

    res.status(200).json(deployment);
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/deployments/:id
 * Deletes a deployment owned by the logged-in user.
 */
export const deleteDeployment = async (req, res, next) => {
  try {
    const deployment = await Deployment.findOneAndDelete({
      _id: req.params.id,
      deployedBy: req.user._id,
    });

    if (!deployment) {
      return res.status(404).json({ message: "Deployment not found" });
    }

    res.status(200).json({ message: "Deployment deleted successfully" });
  } catch (error) {
    next(error);
  }
};

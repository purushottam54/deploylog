import mongoose from "mongoose";
import Incident from "../models/Incident.js";
import Service from "../models/Service.js";
import Deployment from "../models/Deployment.js";

/**
 * GET /api/incidents
 * Lists incidents for the logged-in user with optional filters.
 */
export const getIncidents = async (req, res, next) => {
  try {
    const filter = { reportedBy: req.user._id };
    const { service, deployment, severity, status } = req.query;

    if (service) {
      if (!mongoose.Types.ObjectId.isValid(service)) {
        return res.status(400).json({ message: "Invalid service filter ID" });
      }
      filter.service = service;
    }

    if (deployment) {
      if (!mongoose.Types.ObjectId.isValid(deployment)) {
        return res
          .status(400)
          .json({ message: "Invalid deployment filter ID" });
      }
      filter.deployment = deployment;
    }

    if (severity) {
      filter.severity = severity;
    }

    if (status) {
      filter.status = status;
    }

    const incidents = await Incident.find(filter)
      .populate("service", "name")
      .populate("deployment", "version environment status")
      .populate("reportedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(incidents);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/incidents
 * Reports a new incident, verifying service ownership and optional deployment match.
 */
export const createIncident = async (req, res, next) => {
  try {
    const service = await Service.findById(req.body.service);

    if (!service) {
      return res.status(404).json({ message: "Service not found" });
    }

    if (service.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You do not have permission to report incidents for this service",
      });
    }

    if (req.body.deployment) {
      const deployment = await Deployment.findById(req.body.deployment);

      if (!deployment) {
        return res.status(404).json({ message: "Deployment not found" });
      }

      if (deployment.deployedBy.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          message: "You do not have permission to link this deployment",
        });
      }

      if (deployment.service.toString() !== req.body.service) {
        return res.status(400).json({
          message: "Deployment does not belong to the specified service",
        });
      }
    }

    const incident = await Incident.create({
      ...req.body,
      reportedBy: req.user._id,
    });

    await incident.populate([
      { path: "service", select: "name" },
      { path: "deployment", select: "version environment status" },
      { path: "reportedBy", select: "name email" },
    ]);

    res.status(201).json(incident);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/incidents/:id
 * Updates an incident owned by the logged-in user.
 * Automatically manages resolvedAt via the Incident pre-save hook.
 */
export const updateIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findOne({
      _id: req.params.id,
      reportedBy: req.user._id,
    });

    if (!incident) {
      return res.status(404).json({ message: "Incident not found" });
    }

    if (req.body.deployment) {
      const deployment = await Deployment.findById(req.body.deployment);

      if (!deployment) {
        return res.status(404).json({ message: "Deployment not found" });
      }

      if (deployment.deployedBy.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          message: "You do not have permission to link this deployment",
        });
      }

      if (deployment.service.toString() !== incident.service.toString()) {
        return res.status(400).json({
          message: "Deployment does not belong to the incident's service",
        });
      }
    }

    Object.assign(incident, req.body);
    await incident.save();

    await incident.populate([
      { path: "service", select: "name" },
      { path: "deployment", select: "version environment status" },
      { path: "reportedBy", select: "name email" },
    ]);

    res.status(200).json(incident);
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/incidents/:id
 * Deletes an incident owned by the logged-in user.
 */
export const deleteIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findOneAndDelete({
      _id: req.params.id,
      reportedBy: req.user._id,
    });

    if (!incident) {
      return res.status(404).json({ message: "Incident not found" });
    }

    res.status(200).json({ message: "Incident deleted successfully" });
  } catch (error) {
    next(error);
  }
};

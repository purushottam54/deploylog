import Service from "../models/Service.js";
import Deployment from "../models/Deployment.js";
import Incident from "../models/Incident.js";

/**
 * GET /api/services
 * Lists all services owned by the logged-in user.
 */
export const getServices = async (req, res, next) => {
  try {
    const services = await Service.find({ owner: req.user._id })
      .populate("owner", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(services);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/services
 * Creates a new service owned by the logged-in user.
 */
export const createService = async (req, res, next) => {
  try {
    const service = await Service.create({
      ...req.body,
      owner: req.user._id,
    });

    await service.populate("owner", "name email");

    res.status(201).json(service);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/services/:id
 * Returns a single service owned by the logged-in user.
 */
export const getServiceById = async (req, res, next) => {
  try {
    const service = await Service.findOne({
      _id: req.params.id,
      owner: req.user._id,
    }).populate("owner", "name email");

    if (!service) {
      return res.status(404).json({ message: "Service not found" });
    }

    res.status(200).json(service);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/services/:id
 * Updates a service owned by the logged-in user.
 */
export const updateService = async (req, res, next) => {
  try {
    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      req.body,
      { new: true, runValidators: true }
    ).populate("owner", "name email");

    if (!service) {
      return res.status(404).json({ message: "Service not found" });
    }

    res.status(200).json(service);
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/services/:id
 * Deletes a service if it has no linked deployments or incidents.
 */
export const deleteService = async (req, res, next) => {
  try {
    const service = await Service.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });

    if (!service) {
      return res.status(404).json({ message: "Service not found" });
    }

    const [hasDeployments, hasIncidents] = await Promise.all([
      Deployment.exists({ service: service._id }),
      Incident.exists({ service: service._id }),
    ]);

    if (hasDeployments || hasIncidents) {
      return res.status(409).json({
        message:
          "Cannot delete service with existing deployments or incidents. Remove them first.",
      });
    }

    await service.deleteOne();

    res.status(200).json({ message: "Service deleted successfully" });
  } catch (error) {
    next(error);
  }
};

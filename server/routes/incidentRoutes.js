import express from "express";
import {
  getIncidents,
  createIncident,
  updateIncident,
  deleteIncident,
} from "../controllers/incidentController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  validate,
  validateObjectId,
} from "../middleware/validateMiddleware.js";
import {
  createIncidentSchema,
  updateIncidentSchema,
} from "../validators/incidentValidator.js";

const router = express.Router();

// All incident routes require authentication
router.use(protect);

router
  .route("/")
  .get(getIncidents)
  .post(validate(createIncidentSchema), createIncident);

router
  .route("/:id")
  .patch(validateObjectId("id"), validate(updateIncidentSchema), updateIncident)
  .delete(validateObjectId("id"), deleteIncident);

export default router;

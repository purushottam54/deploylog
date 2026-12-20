import express from "express";
import {
  getServices,
  createService,
  getServiceById,
  updateService,
  deleteService,
} from "../controllers/serviceController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  validate,
  validateObjectId,
} from "../middleware/validateMiddleware.js";
import {
  createServiceSchema,
  updateServiceSchema,
} from "../validators/serviceValidator.js";

const router = express.Router();

// All service routes require authentication
router.use(protect);

router
  .route("/")
  .get(getServices)
  .post(validate(createServiceSchema), createService);

router
  .route("/:id")
  .get(validateObjectId("id"), getServiceById)
  .patch(validateObjectId("id"), validate(updateServiceSchema), updateService)
  .delete(validateObjectId("id"), deleteService);

export default router;

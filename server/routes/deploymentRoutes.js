import express from "express";
import {
  getDeployments,
  createDeployment,
  updateDeployment,
  deleteDeployment,
} from "../controllers/deploymentController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  validate,
  validateObjectId,
} from "../middleware/validateMiddleware.js";
import {
  createDeploymentSchema,
  updateDeploymentSchema,
} from "../validators/deploymentValidator.js";

const router = express.Router();

// All deployment routes require authentication
router.use(protect);

router
  .route("/")
  .get(getDeployments)
  .post(validate(createDeploymentSchema), createDeployment);

router
  .route("/:id")
  .patch(
    validateObjectId("id"),
    validate(updateDeploymentSchema),
    updateDeployment
  )
  .delete(validateObjectId("id"), deleteDeployment);

export default router;

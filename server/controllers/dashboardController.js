import Service from "../models/Service.js";

const VALID_ENVIRONMENTS = ["prod", "staging", "dev"];

/**
 * GET /api/dashboard/summary
 * Aggregates deployment and open-incident metrics per service for req.user.
 * Optional query param: ?environment=prod|staging|dev
 */
export const getDashboardSummary = async (req, res, next) => {
  try {
    const { environment } = req.query;

    if (environment && !VALID_ENVIRONMENTS.includes(environment)) {
      return res.status(400).json({
        message: `Invalid environment. Must be one of: ${VALID_ENVIRONMENTS.join(", ")}`,
      });
    }

    // Build deployment match conditions inside $lookup
    const deploymentMatch = [
      { $eq: ["$service", "$$serviceId"] },
      { $eq: ["$deployedBy", req.user._id] },
    ];
    if (environment) {
      deploymentMatch.push({ $eq: ["$environment", environment] });
    }

    const perService = await Service.aggregate([
      // 1. Start from services owned by the logged-in user
      { $match: { owner: req.user._id } },
      { $sort: { name: 1 } },

      // 2. Join deployments for each service (filtered by environment if provided)
      {
        $lookup: {
          from: "deployments",
          let: { serviceId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $and: deploymentMatch },
              },
            },
            { $project: { status: 1 } },
          ],
          as: "deployments",
        },
      },

      // 3. Join open (non-resolved) incidents for each service
      {
        $lookup: {
          from: "incidents",
          let: { serviceId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$service", "$$serviceId"] },
                    { $eq: ["$reportedBy", req.user._id] },
                    { $ne: ["$status", "resolved"] },
                  ],
                },
              },
            },
            { $project: { _id: 1 } },
          ],
          as: "openIncidentDocs",
        },
      },

      // 4. Compute deployment counts and denominator (excluding in_progress)
      {
        $addFields: {
          totalDeployments: { $size: "$deployments" },
          failedDeployments: {
            $size: {
              $filter: {
                input: "$deployments",
                as: "dep",
                cond: { $eq: ["$$dep.status", "failed"] },
              },
            },
          },
          completedDeployments: {
            $size: {
              $filter: {
                input: "$deployments",
                as: "dep",
                cond: { $ne: ["$$dep.status", "in_progress"] },
              },
            },
          },
          openIncidents: { $size: "$openIncidentDocs" },
        },
      },

      // 5. Calculate failureRate (1 decimal) and shape output fields
      {
        $project: {
          _id: 0,
          serviceId: "$_id",
          name: 1,
          totalDeployments: 1,
          failedDeployments: 1,
          openIncidents: 1,
          failureRate: {
            $cond: [
              { $eq: ["$completedDeployments", 0] },
              0,
              {
                $round: [
                  {
                    $multiply: [
                      {
                        $divide: ["$failedDeployments", "$completedDeployments"],
                      },
                      100,
                    ],
                  },
                  1,
                ],
              },
            ],
          },
        },
      },
    ]);

    // Compute overall totals from perService rows
    const totals = perService.reduce(
      (acc, item) => {
        acc.services += 1;
        acc.deployments += item.totalDeployments;
        acc.openIncidents += item.openIncidents;
        return acc;
      },
      { services: 0, deployments: 0, openIncidents: 0 }
    );

    res.status(200).json({ totals, perService });
  } catch (error) {
    next(error);
  }
};

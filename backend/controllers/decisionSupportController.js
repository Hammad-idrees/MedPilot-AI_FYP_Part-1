const decisionSupportService = require("../services/decisionSupportService");
const { describeCalculators, runCalculator } = require("../utils/calculators");

const wrap = (fn) => async (req, res, next) => {
  try {
    res.json(await fn(req));
  } catch (error) {
    next(error);
  }
};

const patientId = (req) => Number(req.params.patientId);

module.exports = {
  listCalculators: wrap(async () => ({ calculators: describeCalculators() })),
  runCalculator: wrap(async (req) => ({ result: runCalculator(req.params.id, req.body.inputs) })),
  calculatorInputs: wrap((req) => decisionSupportService.calculatorInputs(req.user.id, patientId(req))),
  listGuidelines: wrap(async () => decisionSupportService.listGuidelines()),
  treatmentPlan: wrap(async (req) => ({ plan: await decisionSupportService.treatmentPlan(req.user.id, patientId(req), req.body) })),
  labInterpretation: wrap((req) => decisionSupportService.labInterpretation(req.user.id, patientId(req))),
};

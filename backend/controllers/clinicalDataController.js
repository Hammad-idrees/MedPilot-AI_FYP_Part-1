const service = require("../services/clinicalDataService");

const handler = (fn, status = 200) => async (req, res, next) => {
  try {
    res.status(status).json(await fn(req));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  recordVitals: handler(async (req) => ({ vitals: await service.recordVitals(req.user, req.body) }), 201),
  listVitals: handler(async (req) => ({ vitals: await service.listVitals(req.user, req.params.patientId) })),
  createLabReport: handler(async (req) => ({ report: await service.createLabReport(req.user, req.body) }), 201),
  listLabReports: handler(async (req) => ({ reports: await service.listLabReports(req.user, req.params.patientId) })),
  getLabTrend: handler((req) => service.getLabTrend(req.user, req.params.patientId, req.query.testCode)),
  listReferenceRanges: handler(async () => ({ ranges: await service.listReferenceRanges() })),
  createVisit: handler(async (req) => ({ visit: await service.createVisit(req.user, req.body) }), 201),
  listVisits: handler(async (req) => ({ visits: await service.listVisits(req.user, req.params.patientId) })),
  getPatientOverview: handler((req) => service.getPatientOverview(req.user, req.params.patientId)),
};

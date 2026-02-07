const HistoryLog = require("../models/historyLog");

const logHistory = async ({
  action,
  entity,
  entityId,
  details = {},
  performedBy,
}) => {
  try {
    const log = new HistoryLog({
      action,
      entity,
      entityId,
      details,
      performedBy,
    });
    await log.save();
  } catch (error) {
    console.error("Failed to log history:", error);
  }
};

async function saveHistoryLog({
  action,
  entity,
  entityId,
  details,
  performedBy,
}) {
  return await logHistory({ action, entity, entityId, details, performedBy });
}

module.exports = { logHistory, saveHistoryLog };

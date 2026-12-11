const Alert = require('../models/Alert');

exports.getAlerts = async (req, res, next) => {
  try {
    const query = req.user ? { $or: [{ userId: req.user.id }, { userId: null }] } : {};
    const alerts = await Alert.find(query)
      .sort({ timestamp: -1 })
      .limit(25)
      .lean();

    res.json({ count: alerts.length, alerts });
  } catch (error) {
    next(error);
  }
};

exports.markAlertRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const alert = await Alert.findByIdAndUpdate(id, { isRead: true }, { new: true });
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found.' });
    }
    res.json({ success: true, alert });
  } catch (error) {
    next(error);
  }
};

exports.deleteAlert = async (req, res, next) => {
  try {
    const { id } = req.params;
    await Alert.findByIdAndDelete(id);
    res.json({ success: true, message: 'Alert deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

const SearchHistory = require("../models/SearchHistory");

exports.create = async (req, res) => {
  const { bloodGroup = "", city = "", district = "", state = "", filters = {}, resultCount } = req.body;
  if (!Number.isInteger(Number(resultCount)) || Number(resultCount) < 0) return res.status(400).json({ message: "Result count must be a non-negative whole number" });
  if (bloodGroup && !["A+","A-","B+","B-","AB+","AB-","O+","O-"].includes(bloodGroup)) return res.status(400).json({ message: "Invalid blood group" });
  const history = await SearchHistory.create({
    userId: req.user._id, bloodGroup, city: String(city).trim(), district: String(district).trim(),
    state: String(state).trim(), filters, resultCount: Number(resultCount)
  });
  return res.status(201).json({ history });
};

exports.list = async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const filter = { userId: req.user._id };
  const [history, total] = await Promise.all([
    SearchHistory.find(filter).sort({ searchedAt: -1 }).skip((page - 1) * limit).limit(limit),
    SearchHistory.countDocuments(filter)
  ]);
  return res.json({ history, pagination: { page, pages: Math.ceil(total / limit), total } });
};

exports.getOne = async (req, res) => {
  const history = await SearchHistory.findOne({ _id: req.params.id, userId: req.user._id });
  if (!history) return res.status(404).json({ message: "Search history entry not found" });
  return res.json({ history });
};

exports.removeOne = async (req, res) => {
  const history = await SearchHistory.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!history) return res.status(404).json({ message: "Search history entry not found" });
  return res.json({ message: "Search history entry deleted" });
};

exports.clear = async (req, res) => {
  const result = await SearchHistory.deleteMany({ userId: req.user._id });
  return res.json({ deletedCount: result.deletedCount });
};

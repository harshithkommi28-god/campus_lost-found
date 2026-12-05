const router = require("express").Router();
const User = require("../models/User");
const Item = require("../models/Item");
const Claim = require("../models/Claim");
const { protect, adminOnly } = require("../middleware/auth");

router.use(protect, adminOnly);
router.get("/stats", async (_req, res, next) => {
  try {
    const [users, items, lost, found, open, claims, pendingClaims] = await Promise.all([
      User.countDocuments(), Item.countDocuments(), Item.countDocuments({ type: "lost" }),
      Item.countDocuments({ type: "found" }), Item.countDocuments({ status: "open" }),
      Claim.countDocuments(), Claim.countDocuments({ status: "pending" })
    ]);
    res.json({ success: true, stats: { users, items, lost, found, open, claims, pendingClaims } });
  } catch (e) { next(e); }
});
router.get("/items", async (_req, res, next) => {
  try { res.json({ success: true, items: await Item.find().populate("createdBy", "name email").sort({ createdAt: -1 }) }); }
  catch (e) { next(e); }
});
router.get("/claims", async (_req, res, next) => {
  try { res.json({ success: true, claims: await Claim.find().populate("item").populate("claimant", "name email").sort({ createdAt: -1 }) }); }
  catch (e) { next(e); }
});
router.patch("/items/:id/status", async (req, res, next) => {
  try {
    if (!["open", "claimed", "returned", "closed"].includes(req.body.status))
      return res.status(400).json({ success: false, message: "Invalid item status" });
    const item = await Item.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    res.json({ success: true, item });
  } catch (e) { next(e); }
});
router.delete("/items/:id", async (req, res, next) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    await Claim.deleteMany({ item: item._id });
    res.json({ success: true, message: "Item and associated claims deleted" });
  } catch (e) { next(e); }
});
module.exports = router;

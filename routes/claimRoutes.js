const router = require("express").Router();
const Claim = require("../models/Claim");
const Item = require("../models/Item");
const { protect, adminOnly } = require("../middleware/auth");

router.post("/", protect, async (req, res, next) => {
  try {
    const { itemId, message } = req.body;
    if (!itemId || !message || message.trim().length < 10)
      return res.status(400).json({ success: false, message: "Item ID and a claim message of at least 10 characters are required" });
    const item = await Item.findById(itemId);
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    if (String(item.createdBy) === String(req.user._id)) return res.status(400).json({ success: false, message: "You cannot claim your own listing" });
    if (item.status !== "open") return res.status(400).json({ success: false, message: "This item is no longer available for claims" });
    const claim = await Claim.create({ item: itemId, claimant: req.user._id, message: message.trim() });
    res.status(201).json({ success: true, claim });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ success: false, message: "You have already submitted a claim for this item" });
    next(e);
  }
});

router.get("/mine", protect, async (req, res, next) => {
  try {
    const claims = await Claim.find({ claimant: req.user._id }).populate("item").sort({ createdAt: -1 });
    res.json({ success: true, claims });
  } catch (e) { next(e); }
});

router.get("/received", protect, async (req, res, next) => {
  try {
    const owned = await Item.find({ createdBy: req.user._id }).select("_id");
    const claims = await Claim.find({ item: { $in: owned.map(x => x._id) } })
      .populate("item").populate("claimant", "name email").sort({ createdAt: -1 });
    res.json({ success: true, claims });
  } catch (e) { next(e); }
});

router.patch("/:id/review", protect, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status)) return res.status(400).json({ success: false, message: "Status must be approved or rejected" });
    const claim = await Claim.findById(req.params.id).populate("item");
    if (!claim) return res.status(404).json({ success: false, message: "Claim not found" });
    if (req.user.role !== "admin" && String(claim.item.createdBy) !== String(req.user._id))
      return res.status(403).json({ success: false, message: "Only the listing owner or admin can review this claim" });
    if (claim.status !== "pending") return res.status(400).json({ success: false, message: "This claim has already been reviewed" });
    claim.status = status;
    claim.reviewedBy = req.user._id;
    claim.reviewedAt = new Date();
    await claim.save();
    if (status === "approved") {
      claim.item.status = "claimed";
      await claim.item.save();
      await Claim.updateMany({ item: claim.item._id, _id: { $ne: claim._id }, status: "pending" }, { status: "rejected", reviewedBy: req.user._id, reviewedAt: new Date() });
    }
    res.json({ success: true, claim });
  } catch (e) { next(e); }
});
module.exports = router;

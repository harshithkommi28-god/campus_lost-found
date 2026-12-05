const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Item = require("../models/Item");
const Claim = require("../models/Claim");
const { protect, adminOnly } = require("../middleware/auth");

const uploadDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random()*1e9)}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({ storage, limits: { fileSize: 3 * 1024 * 1024 }, fileFilter: (_req, file, cb) => {
  if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) cb(null, true);
  else cb(new Error("Only JPG, PNG, WEBP or GIF images are allowed"));
}});
const populated = q => q.populate("createdBy", "name email");

router.get("/", async (req, res, next) => {
  try {
    const { search, category, location, type, status, sort } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (location) filter.location = { $regex: String(location).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    if (type) filter.type = type;
    if (status) filter.status = status;
    if (search) filter.$text = { $search: search };
    const items = await populated(Item.find(filter))
      .sort(sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 }).limit(100);
    res.json({ success: true, count: items.length, items });
  } catch (e) { next(e); }
});

router.get("/mine", protect, async (req, res, next) => {
  try {
    const items = await Item.find({ createdBy: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, items });
  } catch (e) { next(e); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const item = await populated(Item.findById(req.params.id));
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    res.json({ success: true, item });
  } catch (e) { next(e); }
});

router.post("/", protect, upload.single("image"), async (req, res, next) => {
  try {
    const { name, category, description, location, date, type } = req.body;
    if (!name || !category || !description || !location || !date || !type)
      return res.status(400).json({ success: false, message: "All item fields except image are required" });
    const item = await Item.create({
      name, category, description, location, date, type,
      image: req.file ? `/uploads/${req.file.filename}` : "",
      createdBy: req.user._id
    });
    const similar = await Item.find({
      _id: { $ne: item._id }, type: type === "lost" ? "found" : "lost",
      category, status: "open",
      $or: [{ name: { $regex: name, $options: "i" } }, { location: { $regex: location, $options: "i" } }]
    }).limit(5).select("name category location type date");
    res.status(201).json({ success: true, item, possibleMatches: similar });
  } catch (e) { next(e); }
});

router.put("/:id", protect, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    if (String(item.createdBy) !== String(req.user._id) && req.user.role !== "admin")
      return res.status(403).json({ success: false, message: "You cannot edit this listing" });
    const allowed = ["name", "category", "description", "location", "date", "status"];
    allowed.forEach(k => { if (req.body[k] !== undefined) item[k] = req.body[k]; });
    await item.save();
    res.json({ success: true, item });
  } catch (e) { next(e); }
});

router.delete("/:id", protect, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    if (String(item.createdBy) !== String(req.user._id) && req.user.role !== "admin")
      return res.status(403).json({ success: false, message: "You cannot delete this listing" });
    await Claim.deleteMany({ item: item._id });
    await item.deleteOne();
    res.json({ success: true, message: "Listing deleted" });
  } catch (e) { next(e); }
});

module.exports = router;

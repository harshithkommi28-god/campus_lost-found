require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Item = require("../models/Item");

const samples = [
  ["Black Wallet", "Accessories", "Black leather wallet with a student bus pass inside.", "Library", "2026-11-20", "found"],
  ["iPhone 13", "Electronics", "Blue iPhone with a clear protective case.", "Cafeteria", "2026-11-21", "lost"],
  ["Calculus Textbook", "Books", "Engineering mathematics textbook, third edition.", "Block A - Room 204", "2026-11-22", "found"],
  ["University ID Card", "ID Cards", "Student ID card with a blue lanyard.", "Main Auditorium", "2026-11-22", "found"],
  ["Silver Water Bottle", "Other", "Steel bottle with a small campus sticker.", "Sports Ground", "2026-11-23", "lost"],
  ["Wireless Earbuds", "Electronics", "White earbuds in a charging case.", "Computer Lab", "2026-11-23", "found"],
  ["House Keys", "Keys", "Three keys attached to a red keychain.", "Parking Area", "2026-11-24", "lost"],
  ["Black Hoodie", "Clothing", "Medium-sized black hoodie with a logo.", "Hostel Block B", "2026-11-24", "found"],
  ["Wrist Watch", "Accessories", "Round dial watch with a brown strap.", "Seminar Hall", "2026-11-25", "lost"],
  ["USB Drive", "Electronics", "32GB silver USB flash drive.", "Library", "2026-11-25", "found"]
];

(async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is required");
    }

    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
      throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const email = process.env.ADMIN_EMAIL.toLowerCase().trim();
    let admin = await User.findOne({ email });

    if (!admin) {
      admin = await User.create({
        name: process.env.ADMIN_NAME || "Harshith",
        email,
        password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
        role: "admin"
      });
      console.log("Administrator account created.");
    } else {
      console.log("Administrator account already exists.");
    }

    if (await Item.countDocuments() === 0) {
      await Item.insertMany(samples.map(
        ([name, category, description, location, date, type]) => ({
          name,
          category,
          description,
          location,
          date,
          type,
          createdBy: admin._id
        })
      ));
      console.log("Sample items added.");
    }

    console.log("Seed completed successfully.");
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();

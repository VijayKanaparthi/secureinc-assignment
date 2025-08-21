const express = require("express")
const mongoose = require("mongoose")
const cors = require("cors")
require("dotenv").config()

const filePath = "./data/US_recipes.json"

const app = express()
app.use(cors())
app.use(express.json())

const recipeSchema = new mongoose.Schema({
  cuisine: String,
  title: String,
  rating: Number,
  prep_time: Number,
  cook_time: Number,
  total_time: Number,
  description: String,
  nutrients: Object,
  serves: String,
})

const Recipe = mongoose.model("Recipe", recipeSchema)

const fs = require("fs")
app.get("/api/load", async (req, res) => {
  try {
    console.log("🔍 Reading JSON file:", filePath)

    let raw = fs.readFileSync(filePath, "utf-8")

    // Replace invalid JSON values
    raw = raw.replace(/\bNaN\b/g, "null").replace(/\bInfinity\b/g, "null")

    console.log("✅ JSON loaded, parsing now...")
    const data = JSON.parse(raw)

    console.log("📊 Total records in file:", Object.keys(data).length)

    const cleaned = Object.values(data).map((r, i) => {
      if (i < 3) console.log("Sample record:", r) // only first few
      return {
        ...r,
        rating: isNaN(r.rating) ? null : r.rating,
        prep_time: isNaN(r.prep_time) ? null : r.prep_time,
        cook_time: isNaN(r.cook_time) ? null : r.cook_time,
        total_time: isNaN(r.total_time) ? null : r.total_time,
      }
    })

    console.log("🗑️ Clearing old DB records...")
    await Recipe.deleteMany({})
    console.log("⬆️ Inserting new records...")
    await Recipe.insertMany(cleaned)

    res.json({ message: "✅ Data loaded successfully" })
  } catch (err) {
    console.error("❌ ERROR in /api/load:", err.message)
    res.status(500).json({ error: "Failed to load data" })
  }
})

app.get("/api/recipes", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 10
    const skip = (page - 1) * limit

    const recipes = await Recipe.find()
      .sort({ rating: -1 })
      .skip(skip)
      .limit(limit)

    const total = await Recipe.countDocuments()
    res.json({ page, limit, total, data: recipes })
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch recipes" })
  }
})

app.get("/api/recipes/search", async (req, res) => {
  try {
    const { calories, title, cuisine, total_time, rating } = req.query
    let query = {}

    if (title) query.title = { $regex: title, $options: "i" }
    if (cuisine) query.cuisine = cuisine
    if (rating) {
      if (rating.startsWith(">="))
        query.rating = { $gte: parseFloat(rating.slice(2)) }
      else if (rating.startsWith("<="))
        query.rating = { $lte: parseFloat(rating.slice(2)) }
      else if (rating.startsWith("="))
        query.rating = parseFloat(rating.slice(1))
    }
    if (total_time) {
      if (total_time.startsWith("<="))
        query.total_time = { $lte: parseInt(total_time.slice(2)) }
      else if (total_time.startsWith(">="))
        query.total_time = { $gte: parseInt(total_time.slice(2)) }
    }
    if (calories) {
      if (calories.startsWith("<="))
        query["nutrients.calories"] = { $lte: parseInt(calories.slice(2)) }
      else if (calories.startsWith(">="))
        query["nutrients.calories"] = { $gte: parseInt(calories.slice(2)) }
      else if (calories.startsWith("="))
        query["nutrients.calories"] = parseInt(calories.slice(1))
    }

    const recipes = await Recipe.find(query).sort({ rating: -1 })
    res.json({ data: recipes })
  } catch (err) {
    res.status(500).json({ error: "Search failed" })
  }
})

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() =>
    app.listen(5000, () =>
      console.log("Server running at 5000 && MongoDB Connected")
    )
  )
  .catch((err) => console.error("Mongo Error:", err))

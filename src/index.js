const express = require("express");
const cors = require("cors");
const session = require("express-session");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const pool = require("./config/db");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Session configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET || "movie-streaming-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  }),
);

// Passport initialization
app.use(passport.initialize());
app.use(passport.session());

// Passport Google OAuth Strategy
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID || "your-google-client-id",
      clientSecret:
        process.env.GOOGLE_CLIENT_SECRET || "your-google-client-secret",
      callbackURL: process.env.GOOGLE_CALLBACK_URL || "/auth/google/callback",
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // Check if user exists
        const result = await pool.query(
          "SELECT * FROM users WHERE google_id = $1",
          [profile.id],
        );

        if (result.rows.length > 0) {
          return done(null, result.rows[0]);
        }

        // Create new user
        const newUser = await pool.query(
          "INSERT INTO users (google_id, email, name, avatar) VALUES ($1, $2, $3, $4) RETURNING *",
          [
            profile.id,
            profile.emails[0].value,
            profile.displayName,
            profile.photos[0]?.value || "",
          ],
        );

        return done(null, newUser.rows[0]);
      } catch (err) {
        return done(err, null);
      }
    },
  ),
);

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const result = await pool.query("SELECT * FROM users WHERE id = $1", [id]);
    done(null, result.rows[0]);
  } catch (err) {
    done(err, null);
  }
});

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "uploads");
const moviesDir = path.join(uploadsDir, "movies");
const thumbnailsDir = path.join(uploadsDir, "thumbnails");

if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
if (!fs.existsSync(moviesDir)) fs.mkdirSync(moviesDir);
if (!fs.existsSync(thumbnailsDir)) fs.mkdirSync(thumbnailsDir);

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === "video") {
      cb(null, moviesDir);
    } else if (file.fieldname === "thumbnail") {
      cb(null, thumbnailsDir);
    } else {
      cb(null, uploadsDir);
    }
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB limit for videos
  fileFilter: (req, file, cb) => {
    if (file.fieldname === "video") {
      const allowedTypes = [
        "video/mp4",
        "video/webm",
        "video/mkv",
        "video/avi",
      ];
      if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error("Invalid video file type"));
      }
    } else if (file.fieldname === "thumbnail") {
      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
      if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error("Invalid image file type"));
      }
    } else {
      cb(null, true);
    }
  },
});

// Auth Routes
app.get(
  "/auth/google",
  passport.authenticate("google", { scope: ["profile", "email"] }),
);

app.get(
  "/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/login" }),
  (req, res) => {
    res.redirect(process.env.FRONTEND_URL || "http://localhost:5173");
  },
);

app.get("/api/auth/user", (req, res) => {
  if (req.isAuthenticated()) {
    res.json({ user: req.user });
  } else {
    res.json({ user: null });
  }
});

app.get("/auth/logout", (req, res) => {
  req.logout(() => {
    res.redirect(process.env.FRONTEND_URL || "http://localhost:5173");
  });
});

// Movie Routes
app.get("/api/movies", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM movies ORDER BY created_at DESC",
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/movies/:id", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM movies WHERE id = $1", [
      req.params.id,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Movie not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin routes - require authentication and admin role
const isAdmin = (req, res, next) => {
  if (req.isAuthenticated() && req.user.is_admin) {
    return next();
  }
  return res.status(403).json({ error: "Admin access required" });
};

app.post(
  "/api/movies",
  isAdmin,
  upload.fields([
    { name: "video", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const { title, description, duration, genre, release_year, rating } =
        req.body;

      const videoUrl = req.files["video"]
        ? `/uploads/movies/${req.files["video"][0].filename}`
        : "";
      const thumbnailUrl = req.files["thumbnail"]
        ? `/uploads/thumbnails/${req.files["thumbnail"][0].filename}`
        : "";

      const result = await pool.query(
        "INSERT INTO movies (title, description, thumbnail, video_url, duration, genre, release_year, rating) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *",
        [
          title,
          description,
          thumbnailUrl,
          videoUrl,
          duration,
          genre,
          release_year,
          rating,
        ],
      );

      res.status(201).json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
);

app.put(
  "/api/movies/:id",
  isAdmin,
  upload.fields([
    { name: "video", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const { title, description, duration, genre, release_year, rating } =
        req.body;

      // Get existing movie
      const existing = await pool.query("SELECT * FROM movies WHERE id = $1", [
        req.params.id,
      ]);
      if (existing.rows.length === 0) {
        return res.status(404).json({ error: "Movie not found" });
      }

      const videoUrl = req.files["video"]
        ? `/uploads/movies/${req.files["video"][0].filename}`
        : existing.rows[0].video_url;
      const thumbnailUrl = req.files["thumbnail"]
        ? `/uploads/thumbnails/${req.files["thumbnail"][0].filename}`
        : existing.rows[0].thumbnail;

      const result = await pool.query(
        "UPDATE movies SET title = $1, description = $2, thumbnail = $3, video_url = $4, duration = $5, genre = $6, release_year = $7, rating = $8 WHERE id = $9 RETURNING *",
        [
          title,
          description,
          thumbnailUrl,
          videoUrl,
          duration,
          genre,
          release_year,
          rating,
          req.params.id,
        ],
      );

      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
);

app.delete("/api/movies/:id", isAdmin, async (req, res) => {
  try {
    const movie = await pool.query("SELECT * FROM movies WHERE id = $1", [
      req.params.id,
    ]);

    if (movie.rows.length === 0) {
      return res.status(404).json({ error: "Movie not found" });
    }

    // Delete files
    if (movie.rows[0].video_url) {
      const videoPath = path.join(__dirname, movie.rows[0].video_url);
      if (fs.existsSync(videoPath)) fs.unlinkSync(videoPath);
    }
    if (movie.rows[0].thumbnail) {
      const thumbPath = path.join(__dirname, movie.rows[0].thumbnail);
      if (fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
    }

    await pool.query("DELETE FROM movies WHERE id = $1", [req.params.id]);
    res.json({ message: "Movie deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Stream video file
app.get("/api/stream/:filename", (req, res) => {
  const filePath = path.join(moviesDir, req.params.filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "Video file not found" });
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunksize = end - start + 1;
    const file = fs.createReadStream(filePath, { start, end });
    const head = {
      "Content-Range": `bytes ${start}-${end}/${fileSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunksize,
      "Content-Type": "video/mp4",
    };
    res.writeHead(206, head);
    file.pipe(res);
  } else {
    const head = {
      "Content-Length": fileSize,
      "Content-Type": "video/mp4",
    };
    res.writeHead(200, head);
    fs.createReadStream(filePath).pipe(res);
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Something went wrong!" });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

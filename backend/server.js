require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
const server = http.createServer(app);

// Allow frontend access
app.use(cors());
app.use(express.json());

// Attach socket.io
const io = require('socket.io')(server, { 
  cors: { origin: "*" } 
});
app.set("io", io);

// Basic test route
app.get("/", (req, res) => {
  res.send("FocusFlow backend running");
});

// Load routes safely
try {
  app.use("/api/auth", require("./routes/auth"));
  app.use("/api/session", require("./routes/session"));
  app.use("/api/monitor", require("./routes/monitor"));
} catch (err) {
  console.warn("⚠️ Some routes not loaded yet:", err.message);
}

// Socket.io (Teacher Dashboard)
io.on("connection", (socket) => {
  console.log("🔌 Socket connected:", socket.id);

  socket.on("join-teacher", () => {
    socket.join("teacher-room");
    console.log("👨‍🏫 Teacher joined dashboard");
  });

  socket.on("disconnect", () => {
    console.log("❌ Socket disconnected:", socket.id);
  });
});

// Environment variables
const PORT = process.env.PORT || 5000;
const MONGO = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/focusflow";

// Connect to MongoDB (clean version for new Mongoose)
mongoose
  .connect(MONGO)
  .then(() => {
    console.log("✅ MongoDB connected");
    server.listen(PORT, () =>
      console.log(`🚀 Server running on port ${PORT}`)
    );
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
  });

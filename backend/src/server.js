const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");

const env = require("./config/env");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { connectDB } = require("./config/db");

const healthRouter = require("./routes/health");
const authRouter = require("./routes/auth");
const resumesRouter = require("./routes/resumes");
const dashboardRouter = require("./routes/dashboard");
const insightsRouter = require("./routes/insights");
const versionsRouter = require("./routes/versions");
const historyRouter = require("./routes/history");

const app = express();

app.set("trust proxy", 1);
app.use(
    cors({
        origin: [process.env.CLIENT_ORIGIN || "http://localhost:5173"],
        credentials: true,
    })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
if (!env.isProd) app.use(morgan("dev"));

// connect once and reuse the connection
let dbPromise;
function ensureDB() {
    if (!dbPromise) {
        dbPromise = connectDB().catch((err) => {
            dbPromise = null; // retry on the next request
            throw err;
        });
    }
    return dbPromise;
}

// every request waits for the database
app.use(async (req, res, next) => {
    try {
        await ensureDB();
        next();
    } catch (err) {
        console.error("DB connection failed:", err.message);
        next(err);
    }
});

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/resumes", resumesRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/insights", insightsRouter);
app.use("/api/versions", versionsRouter);
app.use("/api/history", historyRouter);

app.get("/", (req, res) => {
    res.json({ message: "AI Resume Checker API is running" });
});

app.use(notFound);
app.use(errorHandler);

process.on("unhandledRejection", (reason) => {
    console.error("Unhandled rejection:", reason);
});

// runs only on computer, not on Vercel
if (require.main === module) {
    ensureDB()
        .then(() => {
            app.listen(env.port, () => {
                console.log(`Server listening on http://localhost:${env.port} (${env.nodeEnv})`);
            });
        })
        .catch((err) => {
            console.error("Failed to start server:", err.message);
            process.exit(1);
        });
}

module.exports = app;
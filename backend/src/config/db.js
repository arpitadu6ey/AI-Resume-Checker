const mongoose = require("mongoose");
const env = require("./env");

mongoose.set("strictQuery", true);

mongoose.connection.on("error", (err) => {
    console.error("MongoDB error:", err.message);
});
mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
});

let pending = null;

async function connectDB() {
    if (mongoose.connection.readyState === 1) return; // already connected

    if (!pending) {
        pending = mongoose
            .connect(env.mongoUri, { serverSelectionTimeoutMS: 10_000 })
            .then(() => {
                console.log(
                    `MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`,
                );
            })
            .finally(() => {
                pending = null;
            });
    }
    await pending;
}

module.exports = { connectDB };
const mongoose = require("mongoose");

const connectDB = async () => {
   try {
      const conn = await mongoose.connect(process.env.MONGO_URI, {
         tls: true,
         tlsAllowInvalidCertificates: true, // redundancy for proxy/firewall interception
      });
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
   } catch (error) {
      console.error("❌ MongoDB Connection Error:");
      console.error(error.message);
      
      if (error.message.includes("whitelist")) {
         console.warn("⚠️  IMPORTANT: Your current IP might not be whitelisted in MongoDB Atlas.");
         console.warn("Please go to MongoDB Atlas > Network Access and add your current IP address (or allow 0.0.0.0/0).");
      }
      
      // Do NOT process.exit(1) so the app stays running (e.g. for nodemon to keep watching)
      console.log("🔄 The app is still running. Please fix the DB issue to enable database features.");
   }
};

// Monitor connection events
mongoose.connection.on("error", (err) => {
   console.error(`🔴 MongoDB persistent error: ${err}`);
});

mongoose.connection.on("disconnected", () => {
   console.warn("🟠 MongoDB disconnected. Attempting to reconnect...");
});

module.exports = connectDB;

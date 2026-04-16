const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const connectDB = async () => {
   try {
      console.log("Connecting to MongoDB...");
      const conn = await mongoose.connect(process.env.MONGO_URI, {
         tls: true,
         // tlsAllowInvalidCertificates: false // Default is false
      });
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
      process.exit(0);
   } catch (error) {
      console.error("❌ MongoDB Connection Error:");
      console.error(error.message);
      console.error(error);
      process.exit(1);
   }
};

connectDB();

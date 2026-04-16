const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const connectDB = async () => {
   try {
      console.log("Connecting to MongoDB (WITH tlsAllowInvalidCertificates)...");
      const conn = await mongoose.connect(process.env.MONGO_URI, {
         tls: true,
         tlsAllowInvalidCertificates: true, 
      });
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
      process.exit(0);
   } catch (error) {
      console.error("❌ MongoDB Connection Error:", error.message);
      process.exit(1);
   }
};

connectDB();

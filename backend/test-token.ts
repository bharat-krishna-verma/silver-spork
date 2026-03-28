import { clerkClient } from '@clerk/clerk-sdk-node';
import dotenv from 'dotenv';
dotenv.config();

const tk = process.argv[2];
if(!tk) {
    console.error("No token"); process.exit(1);
}

async function run() {
    try {
        const decoded = await clerkClient.verifyToken(tk, {
            secretKey: process.env.CLERK_SECRET_KEY,
        });
        console.log("Decoded Token:", decoded.sub);
    } catch(err: any) {
        console.error("Clerk Verify Token Error:", err.message);
    }
}
run();

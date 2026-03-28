import { clerkClient } from '@clerk/clerk-sdk-node';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
    try {
        const users = await clerkClient.users.getUserList();
        for(const u of users) {
            console.log("User:", u.id);
            for(const acc of u.externalAccounts) {
                console.log(" - externalAccount provider:", acc.provider);
                try {
                    const tokenResponse = await clerkClient.users.getUserOauthAccessToken(
                        u.id, 
                        acc.provider as any
                    );
                    console.log(" - token response count/data:", Array.isArray(tokenResponse) ? tokenResponse.length : tokenResponse);
                    if (Array.isArray(tokenResponse) && tokenResponse.length > 0) {
                        console.log(" - token sample:", tokenResponse[0].token.substring(0, 10) + '...');
                        console.log(" - token scopes:", tokenResponse[0].scopes);
                    }
                } catch(e: any) {
                    console.error(" - token error:", e.message || e);
                }
            }
        }
    } catch (error) {
        console.error("Top level error:", error);
    }
}
run();

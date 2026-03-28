import { syncOAuthTokensFromClerk } from './src/services/oauth-token.service';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
    try {
        console.log("Starting sync...");
        await syncOAuthTokensFromClerk('user_35npe6Gn42qlBegOYb4UawwQreT');
        console.log("Sync done");
    } catch(e: any) {
        console.error("Error syncing:", e.message, e.stack);
    }
}
run();

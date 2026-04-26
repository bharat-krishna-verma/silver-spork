import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();

p.user.count()
    .then(c => {
        console.log('✅ DB connected! User count:', c);
        p.$disconnect();
    })
    .catch(e => {
        console.error('❌ DB FAILED:', e.message);
        p.$disconnect();
    });

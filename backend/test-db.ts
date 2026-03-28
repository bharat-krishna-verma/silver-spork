import { prisma } from './src/lib/prisma';
async function test() {
    const ints = await prisma.integration.findMany();
    console.log("Integrations:", ints);
}
test();

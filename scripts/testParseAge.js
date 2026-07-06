import { parseAgeInfo } from '../src/app/actions/parseAge';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
async function runTests() {
    const cases = [
        "22歳",
        "3歳年下",
        "2000年生まれ",
        "同い年",
        "1つ上"
    ];
    for (const c of cases) {
        console.log(`Testing: ${c}`);
        const res = await parseAgeInfo(c);
        console.log(`Result:`, res);
    }
}
runTests().catch(console.error);

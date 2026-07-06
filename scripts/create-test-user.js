import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const TEST_EMAIL = 'testuser.login.timeless@gmail.com';
const TEST_PASSWORD = 'TestPass123!';
async function main() {
    var _a, _b, _c, _d, _e;
    console.log('=== テストユーザー ログインテスト ===\n');
    // サービスロールキーがある場合はAdmin APIで確認済みユーザーを作成
    if (serviceRoleKey) {
        console.log('[Admin] Service role keyを使用してAdminユーザー作成');
        const adminClient = createClient(supabaseUrl, serviceRoleKey, {
            auth: { autoRefreshToken: false, persistSession: false }
        });
        const { data, error } = await adminClient.auth.admin.createUser({
            email: TEST_EMAIL,
            password: TEST_PASSWORD,
            email_confirm: true,
        });
        if (error && !error.message.includes('already been registered')) {
            console.error('✗ Admin作成失敗:', error.message);
        }
        else if (data === null || data === void 0 ? void 0 : data.user) {
            console.log('✓ Admin APIでユーザー作成成功:', data.user.id);
        }
        else {
            console.log('→ ユーザーは既に存在している可能性があります');
        }
    }
    else {
        console.log('[注意] SUPABASE_SERVICE_ROLE_KEY が未設定。anon clientでサインアップのみ確認します。');
    }
    // 通常クライアントでログインテスト
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    // 1. ログイン（メール確認済みの場合）
    console.log(`\n[1] ログインテスト: ${TEST_EMAIL}`);
    const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
    });
    if (loginError) {
        if (loginError.message === 'Email not confirmed') {
            console.log('   → メール確認が必要です。');
            console.log('   → Supabase DashboardでAuth設定の "Confirm email" をオフにするか、');
            console.log('      SUPABASE_SERVICE_ROLE_KEY を .env.local に追加してください。');
            console.log('\n--- SUPABASE_SERVICE_ROLE_KEY の取得方法 ---');
            console.log('1. https://supabase.com/dashboard にアクセス');
            console.log('2. プロジェクト → Settings → API');
            console.log('3. "service_role" キーをコピー');
            console.log('4. .env.local に SUPABASE_SERVICE_ROLE_KEY=xxxxx を追加');
            process.exit(0);
        }
        console.error('   ✗ ログイン失敗:', loginError.message);
        process.exit(1);
    }
    console.log('   ✓ ログイン成功!');
    console.log('   - User ID:', (_a = loginData.user) === null || _a === void 0 ? void 0 : _a.id);
    console.log('   - Email:', (_b = loginData.user) === null || _b === void 0 ? void 0 : _b.email);
    console.log('   - Access Token (先頭30文字):', ((_d = (_c = loginData.session) === null || _c === void 0 ? void 0 : _c.access_token) === null || _d === void 0 ? void 0 : _d.slice(0, 30)) + '...');
    // 2. セッション確認
    console.log('\n[2] セッション確認');
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session) {
        console.error('   ✗ セッション取得失敗');
    }
    else {
        console.log('   ✓ セッション有効');
        console.log('   - Expires At:', new Date(((_e = sessionData.session.expires_at) !== null && _e !== void 0 ? _e : 0) * 1000).toLocaleString('ja-JP'));
    }
    // 3. 誤パスワードでのログイン失敗テスト
    console.log('\n[3] 誤パスワードでのログイン失敗テスト');
    await supabase.auth.signOut();
    const { error: wrongPwError } = await supabase.auth.signInWithPassword({
        email: TEST_EMAIL,
        password: 'WrongPassword!',
    });
    if (wrongPwError) {
        console.log('   ✓ 誤パスワードは正しく拒否されました:', wrongPwError.message);
    }
    else {
        console.error('   ✗ 誤パスワードでログインできてしまいました！');
    }
    console.log('\n=== 全テスト完了 ✅ ===');
}
main();

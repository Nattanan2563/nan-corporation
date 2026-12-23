import { defineConfig, devices } from '@playwright/test';

// แก้ 2 ค่านี้ให้ตรงกับแอป
const APP_COMMAND = 'npm run dev';
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
const TEST_WORDS = ['dev', 'sit', 'uat', 'staging', 'test'];

// * หยุดทันทีถ้า BASE_URL ไม่ใช่เครื่องตัวเองหรือระบบทดสอบ
// ! กันไม่ให้เทสต์ไปรันกับ production ห้ามปิด ถ้าชื่อระบบทดสอบไม่เข้าเงื่อนไข ให้เพิ่มคำใน TEST_WORDS
function assertTestHost(url: string): void {
  const host = new URL(url).hostname;
  const isTest = host.split(/[.-]/).slice(0, -1).some((part) => TEST_WORDS.includes(part));
  if (!LOCAL_HOSTS.includes(host) && !isTest) {
    throw new Error(`ไม่รันเทสต์กับ ${host} เพราะไม่ใช่เครื่องตัวเองหรือระบบทดสอบ`);
  }
}

assertTestHost(BASE_URL);
const isLocal = LOCAL_HOSTS.includes(new URL(BASE_URL).hostname);

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // เปิดแอปให้เองเมื่อเทสต์บนเครื่องตัวเอง ถ้าแอปเปิดอยู่แล้วจะใช้ตัวนั้น
  webServer: isLocal
    ? { command: APP_COMMAND, url: BASE_URL, reuseExistingServer: !process.env.CI }
    : undefined,
});

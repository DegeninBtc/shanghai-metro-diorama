import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const audioPath = path.join(rootDir, 'output', 'shanghai_night_jazz.wav');
const outputPath = path.join(rootDir, 'output', 'shanghai_east_nanjing_rd_4k.mp4');

const WIDTH = 3840;
const HEIGHT = 2160;
const FPS = 30;
const DURATION_SEC = 32;
const TOTAL_FRAMES = FPS * DURATION_SEC;
const URL = 'http://127.0.0.1:5173/?capture=1';

async function main() {
  console.log(`Starting 4K UHD (${WIDTH}x${HEIGHT} @ ${FPS}fps, ${DURATION_SEC}s / ${TOTAL_FRAMES} frames) capture...`);

  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=metal',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      `--window-size=${WIDTH},${HEIGHT}`,
      '--no-sandbox',
    ],
  });

  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  page.on('pageerror', (err) => console.error('[PageError]', err));

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__diorama && window.__diorama.renderTourFrame));

  // Spawn FFmpeg receiving 4K JPEG frames on stdin + Shanghai jazz WAV audio
  const ffmpegArgs = [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(FPS),
    '-i', 'pipe:0',
    '-i', audioPath,
    // NO black fade-in at 0s — opens directly on full-brightness 4K panorama!
    '-vf', `fade=t=out:st=${DURATION_SEC - 0.8}:d=0.8`,
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '17',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '256k',
    '-ar', '48000',
    '-shortest',
    '-movflags', '+faststart',
    outputPath,
  ];

  const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'inherit', 'pipe'] });
  let ffmpegErr = '';
  ffmpeg.stderr.on('data', (chunk) => {
    ffmpegErr += chunk.toString();
  });

  const t0 = Date.now();
  const dt = 1 / FPS;

  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const timeSec = i * dt;
    await page.evaluate(
      ({ t, d }) => window.__diorama.renderTourFrame(t, d),
      { t: timeSec, d: dt }
    );

    const jpegBuf = await page.screenshot({ type: 'jpeg', quality: 96 });
    const ok = ffmpeg.stdin.write(jpegBuf);
    if (!ok) {
      await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
    }

    if ((i + 1) % 60 === 0 || i === TOTAL_FRAMES - 1) {
      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      const pct = (((i + 1) / TOTAL_FRAMES) * 100).toFixed(1);
      console.log(`Rendered frame ${i + 1}/${TOTAL_FRAMES} (${pct}%) — ${elapsed}s elapsed`);
    }
  }

  ffmpeg.stdin.end();

  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}:\n${ffmpegErr.slice(-1500)}`));
    });
  });

  await browser.close();
  const totalElapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`\n4K video complete in ${totalElapsed}s -> ${outputPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

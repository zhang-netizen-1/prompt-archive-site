import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const color = name => css.match(new RegExp(`--${name}:\\s*#([\\da-f]{6})`, 'i'))[1].match(/../g).map(n => parseInt(n, 16));
const luminance = rgb => rgb.map(n => n / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4)
  .reduce((sum, n, i) => sum + n * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05);

test('桌面最亮背景上文字达4.5；纸面焦点和跳转链接达标', () => {
  // 保守上界：噪点取纯白（实际噪点更暗），叠加顶部白色渐变的最大不透明度。
  const grainAlpha = Number(css.match(/--grain-fine:.*opacity='([\d.]+)'/)[1]);
  const gradientAlpha = Number(css.match(/radial-gradient\(120% 90% at 50% 0%, rgba\(255,255,255,([\d.]+)\)/)[1]);
  const brightest = color('desk').map(value => {
    const base = value / 255;
    const whiteSoftLight = base <= .25 ? ((16 * base - 12) * base + 4) * base : Math.sqrt(base);
    return ((base * (1 - grainAlpha) + whiteSoftLight * grainAlpha) * (1 - gradientAlpha) + gradientAlpha) * 255;
  });
  assert.ok(contrast(color('chalk-2'), brightest) >= 4.5);
  assert.match(css, /\.breadcrumbs\s*\{[^}]*color: var\(--chalk-2\)/);
  assert.match(css, /\.case-file-no\s*\{[^}]*color: var\(--chalk-2\)/);
  assert.ok(contrast(color('ink'), color('paper')) >= 4.5);
  assert.ok(contrast(color('ink-3'), color('paper')) >= 4.5);
});

test('字号全部引用标尺且不小于12；卡片标题保持单行截断', () => {
  assert.doesNotMatch(css, /font-size:\s*[\d.]+(?:px|em|rem)/);
  const sizes = [...css.matchAll(/--fs-\d+:\s*(\d+)px/g)].map(m => Number(m[1]));
  assert.ok(sizes.every(n => n >= 12));
  assert.match(css, /\.card-title\s*\{[^}]*white-space: nowrap;[^}]*text-overflow: ellipsis;[^}]*min-width: 0/);
});

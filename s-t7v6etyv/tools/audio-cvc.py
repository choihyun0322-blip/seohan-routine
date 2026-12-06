#!/usr/bin/env python3
# ============================================================
# 🔠 CVC 1단계(a·i) 음원 38개 생성 — 서한이 대시보드 v6.0
#   · 단어 20 + 패밀리(라임) 4 + 음소 14 = 38파일
#   · 단어/라임은 edge-tts(en-US-JennyNeural)로 만들고,
#     음소는 TTS가 "kay/tee"처럼 글자 이름을 읽는 문제가 있어
#     단어 mp3에서 해당 음소 구간을 잘라 씁니다(브리프가 허용한 대안).
#   실행: python3 tools/audio-cvc.py [출력폴더]
#   필요: edge_tts(pip), ffmpeg, numpy
# ============================================================
import asyncio, json, os, subprocess, sys, tempfile, math
import numpy as np
import edge_tts

VOICE = 'en-US-JennyNeural'
RATE = '-10%'
SR = 22050                      # 작업 샘플레이트
FRAME = 0.010                   # 10ms 프레임

FAMILIES = [
    ('-at', ['cat', 'sat', 'bat', 'rat', 'mat']),
    ('-an', ['can', 'fan', 'man', 'pan', 'van']),
    ('-it', ['sit', 'hit', 'bit', 'fit', 'pit']),
    ('-in', ['pin', 'bin', 'win', 'tin', 'fin']),
]
WORDS = [w for _, ws in FAMILIES for w in ws]
RIMES = ['at', 'an', 'it', 'in']

# 음소 → (원본 단어, 시작ms, 길이ms)
#   · 파열음은 짧게(터짐만), 마찰음은 길게, 비음·활음은 중간.
#   · 어중 음소 경계가 파형에서 정확히 갈리지 않아 수업에 쓸 길이를 직접 정했어요.
PHONES = {
    'a': ('cat', 95, 150),     # /æ/ — /k/ 터짐 뒤 모음
    'i': ('sit', 165, 130),    # /ɪ/ — /s/ 마찰 뒤 모음
    'c': ('cat', 0, 70),       # /k/ 터짐
    't': ('cat', -110, 110),   # /t/ 끝(막음+터짐)
    's': ('sat', 0, 120),
    'b': ('bat', 0, 55),
    'r': ('rat', 0, 85),
    'm': ('mat', 0, 85),
    'f': ('fan', 0, 110),
    'n': ('man', -120, 120),
    'p': ('pan', 0, 65),
    'h': ('hit', 0, 100),
    'v': ('van', 0, 90),
    'w': ('win', 0, 80),
}


def run(cmd):
    p = subprocess.run(cmd, capture_output=True)
    if p.returncode != 0:
        raise RuntimeError(' '.join(cmd) + '\n' + p.stderr.decode('utf8', 'ignore')[-800:])
    return p.stdout


async def synth(text, out_mp3):
    c = edge_tts.Communicate(text, VOICE, rate=RATE)
    await c.save(out_mp3)


def to_wav(mp3, wav, af=''):
    flt = ['-af', af] if af else []
    run(['ffmpeg', '-y', '-v', 'error', '-i', mp3, *flt,
         '-ac', '1', '-ar', str(SR), '-c:a', 'pcm_s16le', wav])


def read_wav(path):
    raw = run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
    return np.frombuffer(raw, dtype=np.float32)


def envelope(x):
    n = max(1, int(SR * FRAME))
    frames = len(x) // n
    if not frames:
        return np.zeros(0), n
    v = x[:frames * n].reshape(frames, n)
    return np.sqrt((v ** 2).mean(axis=1)), n


def trim_silence(wav, out_wav):
    # 앞뒤 무음을 잘라내고 20ms 여유만 남깁니다.
    af = ('silenceremove=start_periods=1:start_silence=0.02:start_threshold=-45dB,'
          'areverse,silenceremove=start_periods=1:start_silence=0.02:start_threshold=-45dB,areverse')
    to_wav(wav, out_wav, af)


def spans(wav):
    x = read_wav(wav)
    env, n = envelope(x)
    if not len(env):
        return None
    peak = float(env.max()) or 1.0
    on = env > peak * 0.06
    idx = np.where(on)[0]
    if not len(idx):
        return None
    a, b = int(idx[0]), int(idx[-1]) + 1
    # 모음(가장 에너지가 큰 연속 구간)
    hi = env > peak * 0.35
    best = (0, 0, 0)
    run_start = None
    for i, v in enumerate(hi):
        if v and run_start is None:
            run_start = i
        if (not v or i == len(hi) - 1) and run_start is not None:
            end = i if not v else i + 1
            score = float(env[run_start:end].sum())
            if score > best[0]:
                best = (score, run_start, end)
            run_start = None
    _, va, vb = best
    if va == vb:
        va, vb = a + int((b - a) * 0.15), a + int((b - a) * 0.85)
    return {'x': x, 'n': n, 'start': a * n, 'end': b * n, 'va': va * n, 'vb': vb * n}


def write_mp3(clip, out_mp3, bps='64k'):
    tmp = out_mp3 + '.f32'
    clip.astype(np.float32).tofile(tmp)
    run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', tmp,
         '-c:a', 'libmp3lame', '-b:a', bps, '-ar', str(SR), out_mp3])
    os.remove(tmp)


def norm_rms(clip, target=0.10, cap=0.95):
    rms = float(np.sqrt((clip ** 2).mean())) if len(clip) else 0.0
    if rms <= 1e-6:
        return clip
    g = target / rms
    peak = float(np.abs(clip).max()) or 1.0
    return clip * min(g, cap / peak)


def save_clip(x, a, b, out_mp3, fade=0.006, target=0.10):
    """x 전체에서 [a,b] 구간을 잘라 페이드·음량을 맞춰 mp3로 저장."""
    a, b = max(0, int(a)), min(len(x), int(b))
    if b - a < int(SR * 0.03):
        b = min(len(x), a + int(SR * 0.06))
    clip = x[a:b].copy()
    f = int(SR * fade)
    if len(clip) > 2 * f and f > 0:
        clip[:f] *= np.linspace(0, 1, f, dtype=np.float32)
        clip[-f:] *= np.linspace(1, 0, f, dtype=np.float32)
    write_mp3(norm_rms(clip, target), out_mp3, '48k')


def qc(path):
    raw = run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'])
    x = np.frombuffer(raw, dtype=np.float32)
    dur = len(x) / SR
    peak = float(np.abs(x).max()) if len(x) else 0.0
    rms = float(np.sqrt((x ** 2).mean())) if len(x) else 0.0
    return {'dur': round(dur, 3), 'peak': round(peak, 3), 'rms': round(rms, 4)}


async def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 else 'audio'
    os.makedirs(out_dir, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix='cvc-')
    sources = {}

    # 1) 단어·라임 합성 + 무음 정리
    for text in WORDS + RIMES:
        mp3 = os.path.join(tmp, text + '.raw.mp3')
        wav = os.path.join(tmp, text + '.wav')
        await synth(text, mp3)
        trim_silence(mp3, wav)
        sources[text] = wav

    manifest = {'voice': VOICE, 'rate': RATE, 'files': {}, 'qc': {}}

    # 2) 단어 20 + 라임 4
    for fam, words in FAMILIES:
        for w in words:
            dst = os.path.join(out_dir, 'cvc_' + w + '.mp3')
            save_clip(read_wav(sources[w]), 0, 10 ** 9, dst, target=0.11)
            manifest['files']['word:' + w] = 'cvc_' + w
    for r in RIMES:
        dst = os.path.join(out_dir, 'cvc_rime_' + r + '.mp3')
        save_clip(read_wav(sources[r]), 0, 10 ** 9, dst, target=0.11)
        manifest['files']['rime:' + r] = 'cvc_rime_' + r

    # 3) 음소 14 — 단어에서 구간을 잘라요
    cache = {}
    for ph, (src_word, start_ms, len_ms) in PHONES.items():
        if src_word not in cache:
            cache[src_word] = read_wav(sources[src_word])
        x = cache[src_word]
        a = (len(x) + int(SR * start_ms / 1000.0)) if start_ms < 0 else int(SR * start_ms / 1000.0)
        b = a + int(SR * len_ms / 1000.0)
        dst = os.path.join(out_dir, 'cvc_ph_' + ph + '.mp3')
        save_clip(x, a, b, dst, target=0.12)
        manifest['files']['phone:' + ph] = 'cvc_ph_' + ph
        manifest.setdefault('source', {})[ph] = '%s:%dms+%dms' % (src_word, start_ms, len_ms)

    # 4) QC
    for key, stem in manifest['files'].items():
        manifest['qc'][key] = qc(os.path.join(out_dir, stem + '.mp3'))
    with open(os.path.join(out_dir, 'cvc-audio.json'), 'w', encoding='utf8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)

    total = sum(os.path.getsize(os.path.join(out_dir, s + '.mp3')) for s in manifest['files'].values())
    print('files=%d total=%dB (%.1fKB)' % (len(manifest['files']), total, total / 1024))
    bad = []
    for k, v in manifest['qc'].items():
        if k.startswith('phone:') and not (0.03 <= v['dur'] <= 0.30):
            bad.append((k, v))
        if k.startswith('word:') and not (0.25 <= v['dur'] <= 1.4):
            bad.append((k, v))
        if v['rms'] < 0.005:
            bad.append((k, v, 'quiet'))
    for k, v in manifest['qc'].items():
        print('%-12s dur=%5.3f peak=%.2f rms=%.3f' % (k, v['dur'], v['peak'], v['rms']))
    print('QC 이상:', bad if bad else '없음')

if __name__ == '__main__':
    asyncio.run(main())
